/** Seven emirates of the UAE — representative coordinates for Open-Meteo */
const UAE_EMIRATES = [
  { id: "abu-dhabi", name: "Abu Dhabi", lat: 24.4539, lon: 54.3773 },
  { id: "dubai", name: "Dubai", lat: 25.2048, lon: 55.2708 },
  { id: "sharjah", name: "Sharjah", lat: 25.3573, lon: 55.4033 },
  { id: "ajman", name: "Ajman", lat: 25.4052, lon: 55.5136 },
  { id: "umm-al-quwain", name: "Umm Al Quwain", lat: 25.565, lon: 55.5552 },
  { id: "ras-al-khaimah", name: "Ras Al Khaimah", lat: 25.8007, lon: 55.9762 },
  { id: "fujairah", name: "Fujairah", lat: 25.1288, lon: 56.3264 },
];

/** WMO weather interpretation codes (Open-Meteo daily weather_code) */
function describeWeatherCode(code) {
  const wmo = {
    0: { label: "Clear sky", icon: "☀️" },
    1: { label: "Mainly clear", icon: "🌤️" },
    2: { label: "Partly cloudy", icon: "⛅" },
    3: { label: "Overcast", icon: "☁️" },
    45: { label: "Foggy", icon: "🌫️" },
    48: { label: "Icy fog", icon: "🌫️" },
    51: { label: "Light drizzle", icon: "🌦️" },
    53: { label: "Drizzle", icon: "🌦️" },
    55: { label: "Heavy drizzle", icon: "🌧️" },
    56: { label: "Freezing drizzle", icon: "🌧️" },
    57: { label: "Heavy freezing drizzle", icon: "🌧️" },
    61: { label: "Light rain", icon: "🌧️" },
    63: { label: "Rain", icon: "🌧️" },
    65: { label: "Heavy rain", icon: "🌧️" },
    66: { label: "Freezing rain", icon: "🌧️" },
    67: { label: "Heavy freezing rain", icon: "🌧️" },
    71: { label: "Light snow", icon: "🌨️" },
    73: { label: "Snow", icon: "❄️" },
    75: { label: "Heavy snow", icon: "❄️" },
    77: { label: "Snow grains", icon: "🌨️" },
    80: { label: "Rain showers", icon: "🌦️" },
    81: { label: "Heavy rain showers", icon: "⛈️" },
    82: { label: "Violent rain showers", icon: "⛈️" },
    85: { label: "Snow showers", icon: "🌨️" },
    86: { label: "Heavy snow showers", icon: "🌨️" },
    95: { label: "Thunderstorm", icon: "⛈️" },
    96: { label: "Thunderstorm & hail", icon: "⛈️" },
    99: { label: "Severe thunderstorm", icon: "⛈️" },
  };
  return (
    wmo[code] ?? {
      label: "Weather",
      icon: "🌡️",
    }
  );
}

function formatDateLong(isoDate) {
  const [y, m, d] = isoDate.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}

/**
 * Index for “tomorrow” in the forecast grid: Open-Meteo uses the location
 * timezone with daily.time[0] = today there, so index 1 is tomorrow.
 */
function tomorrowForecastIndex(daily) {
  if (!daily?.time?.length) return -1;
  if (daily.time.length > 1) return 1;
  return 0;
}

function show(el, visible) {
  el.classList.toggle("hidden", !visible);
}

function setLoading(isLoading) {
  show(document.getElementById("stateLoading"), isLoading);
}

function setError(message) {
  const errEl = document.getElementById("stateError");
  document.getElementById("errorMessage").textContent = message;
  show(errEl, true);
  show(document.getElementById("stateContent"), false);
}

function clearError() {
  show(document.getElementById("stateError"), false);
}

function setLocationLabel(emirateName) {
  document.getElementById("locationLabel").textContent = `${emirateName} · UAE`;
}

function populateEmirateSelect(selectEl) {
  selectEl.replaceChildren();
  for (const em of UAE_EMIRATES) {
    const opt = document.createElement("option");
    opt.value = em.id;
    opt.textContent = em.name;
    selectEl.appendChild(opt);
  }
}

function getEmirateById(id) {
  return UAE_EMIRATES.find((e) => e.id === id) ?? UAE_EMIRATES[0];
}

async function fetchForecast(lat, lon) {
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.searchParams.set("latitude", String(lat));
  url.searchParams.set("longitude", String(lon));
  url.searchParams.set(
    "daily",
    "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max"
  );
  url.searchParams.set("timezone", "auto");
  const res = await fetch(url.toString());
  if (!res.ok) throw new Error("Weather service unavailable");
  return res.json();
}

async function load() {
  const selectEl = document.getElementById("emirateSelect");
  const emirate = getEmirateById(selectEl.value);

  setLoading(true);
  clearError();
  show(document.getElementById("stateContent"), false);
  setLocationLabel(emirate.name);

  try {
    const forecast = await fetchForecast(emirate.lat, emirate.lon);
    const daily = forecast.daily;
    const idx = tomorrowForecastIndex(daily);
    if (idx < 0 || idx >= daily.time.length) {
      throw new Error("Could not find tomorrow in the forecast");
    }

    const code = daily.weather_code[idx];
    const { label, icon } = describeWeatherCode(code);
    const tMax = daily.temperature_2m_max[idx];
    const tMin = daily.temperature_2m_min[idx];
    const precip = daily.precipitation_probability_max[idx];
    const wind = daily.wind_speed_10m_max[idx];

    const unitTemp = forecast.daily_units?.temperature_2m_max ?? "°C";
    const unitWind = forecast.daily_units?.wind_speed_10m_max ?? "km/h";

    document.getElementById("tomorrowDate").textContent = formatDateLong(
      daily.time[idx]
    );
    document.getElementById("weatherIcon").textContent = icon;
    document.getElementById("conditionText").textContent = label;
    document.getElementById("tempHigh").textContent = `${Math.round(tMax)}${unitTemp}`;
    document.getElementById("tempLow").textContent = `${Math.round(tMin)}${unitTemp}`;
    document.getElementById("precipChance").textContent =
      precip != null ? `${precip}%` : "—";
    document.getElementById("windMax").textContent =
      wind != null ? `${Math.round(wind)} ${unitWind}` : "—";
    document.getElementById("sourceNote").textContent =
      `Forecast for ${emirate.name} · Open-Meteo · Asia/Dubai`;

    setLoading(false);
    show(document.getElementById("stateContent"), true);
  } catch (e) {
    setLoading(false);
    const msg =
      e instanceof Error
        ? e.message
        : "Something went wrong loading the forecast.";
    setError(msg);
    setLocationLabel(emirate.name);
  }
}

const selectEl = document.getElementById("emirateSelect");
populateEmirateSelect(selectEl);
selectEl.addEventListener("change", () => {
  load();
});

document.getElementById("retryBtn").addEventListener("click", () => {
  load();
});

load();
