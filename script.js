// =====================================================================
// API manzillari (https://github.com/DovAzencot/ApiCountries hujjati)
// =====================================================================
const API_URL = "https://www.apicountries.com/countries";
// Asosiy API ishlamasa, xuddi shu ma'lumotlar GitHub'dagi data.json'dan olinadi
const FALLBACK_URL =
  "https://raw.githubusercontent.com/DovAzencot/ApiCountries/main/data.json";

// =====================================================================
// DOM elementlari
// =====================================================================
const $ = (id) => document.getElementById(id);

const root = document.documentElement;
const home = $("home");
const main = $("main");
const theme = $("theme");
const modeName = document.querySelector(".mode-name");
const moon = $("moon");
const searchIcon = $("search-icon");
const search = $("search");
const filter = $("filter");
const filterLabel = document.querySelector(".selector span");
const options = document.querySelector(".options");
const backBtn = $("back-btn");
const arrow = $("arrow");
const loading = document.querySelector(".loading");

const countryPage = $("country-page");
const bigFlag = $("big-flag");
const cn = $("cn");
const col1Span = document.getElementsByClassName("col-1-span");
const col2Span = document.getElementsByClassName("col-2-span");
const borderCountries = $("border-countries");

// =====================================================================
// Holat (state)
// =====================================================================
let countries = [];
const byCode = new Map(); // alpha3Code -> davlat (chegaradoshlarni tez topish uchun)
let cards = []; // har bir davlatning kartasi (countries bilan bir xil tartibda)
let activeRegion = "all";
let homeScroll = 0;

// =====================================================================
// Yordamchi funksiyalar
// =====================================================================
const numberFormat = new Intl.NumberFormat("en-US");
const formatNumber = (n) => (typeof n === "number" ? numberFormat.format(n) : "—");

const escapeHTML = (value) =>
  String(value ?? "—").replace(
    /[&<>"']/g,
    (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]
  );

const joinNames = (list) =>
  Array.isArray(list) && list.length ? list.map((item) => item.name).join(", ") : "—";

const flagOf = (country) => country.flags?.svg || country.flags?.png || country.flag || "";

// data.json ba'zan "[...]" qavslarisiz keladi — ikkala holatni ham qo'llab-quvvatlaymiz
function parseCountries(text) {
  const trimmed = text.trim();
  const data = JSON.parse(trimmed.startsWith("[") ? trimmed : `[${trimmed}]`);
  if (!Array.isArray(data)) throw new Error("Kutilmagan javob formati");
  return data;
}

async function loadCountries(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`HTTP ${response.status}: ${url}`);
  return parseCountries(await response.text());
}

// =====================================================================
// Ma'lumotlarni olish va chizish
// =====================================================================
async function fetchData() {
  try {
    try {
      countries = await loadCountries(API_URL);
    } catch (apiError) {
      console.warn("Asosiy API ishlamadi, zaxira manbaga o'tilmoqda:", apiError);
      countries = await loadCountries(FALLBACK_URL);
    }

    countries.sort((a, b) => a.name.localeCompare(b.name));
    countries.forEach((country) => byCode.set(country.alpha3Code, country));

    renderCountries();
    loading.remove();
  } catch (error) {
    console.error("Error fetching data:", error);
    loading.innerHTML = `<p class="error">Ma'lumotlarni yuklab bo'lmadi. Internet aloqasini tekshirib, sahifani yangilang.</p>`;
  }
}

function renderCountries() {
  // Barcha kartalar bitta innerHTML orqali chiziladi (har safar "+=" qilish juda sekin)
  main.innerHTML = countries
    .map(
      (country, index) => `<div class="country text-left" data-index="${index}" tabindex="0">
        <div class="flag-container">
          <img class="flag" src="${escapeHTML(flagOf(country))}" alt="${escapeHTML(country.name)} flag" loading="lazy" decoding="async">
        </div>
        <div class="country-details">
          <h2 class="country-name">${escapeHTML(country.name)}</h2>
          <span class="font-bigger"><b>Population: </b>${formatNumber(country.population)}</span>
          <span class="font-bigger"><b>Region: </b>${escapeHTML(country.region)}</span>
          <span class="font-bigger"><b>Capital: </b>${escapeHTML(country.capital)}</span>
        </div>
      </div>`
    )
    .join("");

  cards = Array.from(main.children);
}

// Qidiruv va region filtri birgalikda ishlaydi
function applyFilters() {
  const query = search.value.trim().toLowerCase();

  countries.forEach((country, i) => {
    const matchesName =
      !query ||
      country.name.toLowerCase().includes(query) ||
      (country.nativeName || "").toLowerCase().includes(query);
    const matchesRegion =
      activeRegion === "all" || (country.region || "").toLowerCase() === activeRegion;

    cards[i].hidden = !(matchesName && matchesRegion);
  });
}

// =====================================================================
// Davlat haqidagi batafsil sahifa
// =====================================================================
function displayCountry(country) {
  if (!country) return;

  if (home.style.display !== "none") homeScroll = document.documentElement.scrollTop;
  home.style.display = "none";
  countryPage.style.transform = "translateX(0)";
  countryPage.scrollTop = 0;

  bigFlag.src = flagOf(country);
  bigFlag.alt = `${country.name} flag`;
  cn.textContent = country.name;

  const col1 = [
    ["Native Name", country.nativeName],
    ["Population", formatNumber(country.population)],
    ["Region", country.region],
    ["Sub Region", country.subregion],
    ["Capital", country.capital],
  ];
  const col2 = [
    ["Top Level Domain", (country.topLevelDomain || []).join(", ") || "—"],
    ["Currencies", joinNames(country.currencies)],
    ["Languages", joinNames(country.languages)],
  ];
  col1.forEach(([label, value], i) => (col1Span[i].innerHTML = `<b>${label}: </b>${escapeHTML(value)}`));
  col2.forEach(([label, value], i) => (col2Span[i].innerHTML = `<b>${label}: </b>${escapeHTML(value)}`));

  // chegaradosh davlatlar (alpha3Code orqali Map'dan topiladi)
  const neighbours = (country.borders || []).map((code) => byCode.get(code)).filter(Boolean);
  const borderHTML = neighbours.length
    ? neighbours
        .map((n) => `<span class="border" data-code="${escapeHTML(n.alpha3Code)}" tabindex="0">${escapeHTML(n.name)}</span>`)
        .join("")
    : "<span>None</span>";

  borderCountries.innerHTML = `<b style="min-width: 15ch">Border Countries: </b><div>${borderHTML}</div>`;
}

function goHome() {
  home.style.display = "block";
  document.documentElement.scrollTop = homeScroll;
  countryPage.style.transform = "translateX(100%)";
}

// =====================================================================
// Hodisalar (event delegation — har bir karta uchun alohida listener kerak emas)
// =====================================================================
const onActivate = (element, handler) => {
  element.addEventListener("click", handler);
  element.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      handler(e);
    }
  });
};

onActivate(main, (e) => {
  const card = e.target.closest(".country");
  if (card) displayCountry(countries[card.dataset.index]);
});

onActivate(borderCountries, (e) => {
  const border = e.target.closest(".border");
  if (border) displayCountry(byCode.get(border.dataset.code));
});

search.addEventListener("input", applyFilters);

filter.addEventListener("click", (e) => {
  const region = e.target.closest(".region");
  if (region) {
    activeRegion = region.dataset.value.toLowerCase();
    filterLabel.textContent = activeRegion === "all" ? "Filter By Region" : region.textContent;
    applyFilters();
  }
  options.classList.toggle("options-opened");
});

// dropdown tashqarisiga bosilganda yopiladi
document.addEventListener("click", (e) => {
  if (!filter.contains(e.target)) options.classList.remove("options-opened");
});

onActivate(backBtn, goHome);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && home.style.display === "none") goHome();
});

// =====================================================================
// Tema (dark / light) — localStorage'da saqlanadi
// =====================================================================
let mode = localStorage.getItem("mode") || "light";

const THEMES = {
  dark: { bg: "#202c37", text: "#ffffff", lbg: "#2b3945", icon: "regular", label: "Light" },
  light: { bg: "#fafafa", text: "#111517", lbg: "#ffffff", icon: "solid", label: "Dark" },
};

function changeTheme() {
  const t = THEMES[mode] || THEMES.light;
  root.style.setProperty("--bg", t.bg);
  root.style.setProperty("--text", t.text);
  root.style.setProperty("--lbg", t.lbg);
  moon.src = `icons/moon-${t.icon}.svg`;
  searchIcon.src = `icons/search-${t.icon}.svg`;
  arrow.src = `icons/arrow-left-${t.icon}.svg`;
  modeName.textContent = `${t.label} Mode`;
}

theme.addEventListener("click", () => {
  mode = mode === "dark" ? "light" : "dark";
  localStorage.setItem("mode", mode);
  changeTheme();
});

changeTheme();
fetchData();
