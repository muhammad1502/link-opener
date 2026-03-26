const textarea = document.getElementById('keywords');
const button = document.getElementById('openLinks');

// 1. Load saved phrases from storage when the popup opens
document.addEventListener('DOMContentLoaded', () => {
  chrome.storage.local.get(['savedPhrases'], (result) => {
    if (result.savedPhrases) {
      textarea.value = result.savedPhrases;
    }
  });
});

button.addEventListener('click', async () => {
  const text = textarea.value;

  // 2. Save the current text to storage immediately
  chrome.storage.local.set({ savedPhrases: text });

  const keywords = text.split('\n').map(k => k.trim()).filter(k => k.length > 0);

  if (keywords.length === 0) {
    alert("Please enter at least one phrase.");
    return;
  }

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: findAndReturnLinks,
    args: [keywords]
  }, (results) => {
    if (results && results[0].result) {
      const links = results[0].result;
      links.forEach(url => {
        chrome.tabs.create({ url, active: false });
      });
    }
  });
});

// Logic to scan the page for links
function findAndReturnLinks(keywords) {
  const allLinks = Array.from(document.querySelectorAll('a'));
  
  const matches = allLinks
    .filter(link => {
      const linkText = link.innerText.toLowerCase();
      return keywords.some(k => linkText.includes(k.toLowerCase()));
    })
    .map(link => link.href);

  // Return only unique URLs to avoid opening the same tab twice
  return [...new Set(matches)];
}