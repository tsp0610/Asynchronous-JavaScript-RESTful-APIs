// DOM Elements
const searchForm = document.getElementById('search-form');
const cityInput = document.getElementById('city-input');
const weatherContent = document.getElementById('weather-content');
const loadingState = document.getElementById('loading-state');
const errorContainer = document.getElementById('error-container');

// Weather Data Elements
const cityNameEl = document.getElementById('city-name');
const tempEl = document.getElementById('temperature');
const iconEl = document.getElementById('weather-icon');
const descEl = document.getElementById('weather-text');
const feelsLikeEl = document.getElementById('feels-like');
const humidityEl = document.getElementById('humidity');
const windSpeedEl = document.getElementById('wind-speed');

// WMO Weather Code Mapping
const weatherCodeMap = {
    0: { desc: 'Clear sky', icon: '☀️' },
    1: { desc: 'Mainly clear', icon: '🌤️' },
    2: { desc: 'Partly cloudy', icon: '⛅' },
    3: { desc: 'Overcast', icon: '☁️' },
    45: { desc: 'Fog', icon: '🌫️' },
    48: { desc: 'Depositing rime fog', icon: '🌫️' },
    51: { desc: 'Light drizzle', icon: '🌧️' },
    53: { desc: 'Moderate drizzle', icon: '🌧️' },
    55: { desc: 'Dense drizzle', icon: '🌧️' },
    56: { desc: 'Light freezing drizzle', icon: '🌧️❄️' },
    57: { desc: 'Dense freezing drizzle', icon: '🌧️❄️' },
    61: { desc: 'Slight rain', icon: '🌧️' },
    63: { desc: 'Moderate rain', icon: '🌧️' },
    65: { desc: 'Heavy rain', icon: '🌧️' },
    66: { desc: 'Light freezing rain', icon: '🌧️❄️' },
    67: { desc: 'Heavy freezing rain', icon: '🌧️❄️' },
    71: { desc: 'Slight snow fall', icon: '❄️' },
    73: { desc: 'Moderate snow fall', icon: '❄️' },
    75: { desc: 'Heavy snow fall', icon: '❄️' },
    77: { desc: 'Snow grains', icon: '❄️' },
    80: { desc: 'Slight rain showers', icon: '🌦️' },
    81: { desc: 'Moderate rain showers', icon: '🌧️' },
    82: { desc: 'Violent rain showers', icon: '⛈️' },
    85: { desc: 'Slight snow showers', icon: '🌨️' },
    86: { desc: 'Heavy snow showers', icon: '🌨️' },
    95: { desc: 'Thunderstorm', icon: '⛈️' },
    96: { desc: 'Thunderstorm with light hail', icon: '⛈️🧊' },
    99: { desc: 'Thunderstorm with heavy hail', icon: '⛈️🧊' },
};

// Map weather codes considering day/night
const getWeatherDetails = (code, isDay) => {
    let details = weatherCodeMap[code] || { desc: 'Unknown', icon: '❓' };
    
    // Switch to moon icon for clear night
    if (code === 0 && !isDay) {
        return { desc: 'Clear sky', icon: '🌙' };
    }
    // Switch to night partly cloudy
    if ((code === 1 || code === 2) && !isDay) {
         return { desc: details.desc, icon: '☁️🌙' };
    }
    return details;
};

// Utility function to wait (for smooth UI transitions)
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// UI State Management
const showLoading = () => {
    weatherContent.classList.add('hidden');
    errorContainer.classList.add('hidden');
    loadingState.classList.remove('hidden');
};

const showError = (message) => {
    loadingState.classList.add('hidden');
    weatherContent.classList.add('hidden');
    errorContainer.textContent = message;
    errorContainer.classList.remove('hidden');
};

const showWeather = () => {
    loadingState.classList.add('hidden');
    errorContainer.classList.add('hidden');
    weatherContent.classList.remove('hidden');
};

const updateTheme = (isDay) => {
    if (isDay) {
        document.body.classList.remove('night-mode');
    } else {
        document.body.classList.add('night-mode');
    }
};

// Core Async Logic
const fetchWeather = async (cityName) => {
    showLoading();
    
    try {
        // Step 1: Geocoding API to get lat/long from city name
        const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityName)}&count=1&language=en&format=json`;
        const geoResponse = await fetch(geoUrl);
        
        if (!geoResponse.ok) {
            throw new Error(`Geocoding network error: ${geoResponse.status}`);
        }
        
        const geoData = await geoResponse.json();
        
        // Handle city not found
        if (!geoData.results || geoData.results.length === 0) {
            throw new Error(`City "${cityName}" not found. Please try another search.`);
        }
        
        const { latitude, longitude, name, country } = geoData.results[0];

        // Artificial delay for smooth UX
        await delay(500);

        // Step 2: Weather API to get current weather using coordinates
        const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m&timezone=auto`;
        const weatherResponse = await fetch(weatherUrl);
        
        if (!weatherResponse.ok) {
            throw new Error(`Weather network error: ${weatherResponse.status}`);
        }
        
        const weatherData = await weatherResponse.json();
        const current = weatherData.current;
        
        // Step 3: Parse and Render Data
        renderWeatherData({
            name: `${name}, ${country}`,
            temp: current.temperature_2m,
            feelsLike: current.apparent_temperature,
            humidity: current.relative_humidity_2m,
            windSpeed: current.wind_speed_10m,
            code: current.weather_code,
            isDay: current.is_day === 1
        });
        
    } catch (error) {
        console.error("Weather Fetching Error:", error);
        showError(error.message || "Failed to fetch weather data. Please try again later.");
    }
};

const renderWeatherData = (data) => {
    const { desc, icon } = getWeatherDetails(data.code, data.isDay);
    
    cityNameEl.textContent = data.name;
    tempEl.textContent = Math.round(data.temp);
    iconEl.textContent = icon;
    descEl.textContent = desc;
    feelsLikeEl.textContent = `${Math.round(data.feelsLike)}°C`;
    humidityEl.textContent = `${data.humidity}%`;
    windSpeedEl.textContent = `${Math.round(data.windSpeed)} km/h`;
    
    updateTheme(data.isDay);
    showWeather();
};

// Event Listeners
searchForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const city = cityInput.value.trim();
    if (city) {
        fetchWeather(city);
        // Optional: blur input to hide mobile keyboard
        cityInput.blur();
    }
});

// Load default weather on start (e.g., London)
document.addEventListener('DOMContentLoaded', () => {
    fetchWeather('London');
});
