const fs = require('fs');
const path = require('path');

const FULFILLERS_DIR = path.join(__dirname, 'fulfillers');
const OUTPUT_FILE = path.join(__dirname, 'Index.txt');

function extractField(content, fieldName) {
    const regex = new RegExp(`- \\*\\*${fieldName}\\*\\*: (.*)$`, 'm');
    const match = content.match(regex);
    return match ? match[1].trim() : '';
}

function extractDescription(content) {
    let desc = extractField(content, 'Description');
    if (!desc) desc = extractField(content, 'Purpose');
    return desc;
}

function findSpecFiles(dir, relativePath = '') {
    let results = [];
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        const relPath = relativePath ? path.join(relativePath, entry.name) : entry.name;
        if (entry.isDirectory()) {
            results = results.concat(findSpecFiles(fullPath, relPath));
        } else if (entry.isFile() && entry.name === 'spec.txt') {
            const content = fs.readFileSync(fullPath, 'utf8');
            const name = extractField(content, 'Name');
            const version = extractField(content, 'Version');
            const complexity = extractField(content, 'Complexity');
            let description = extractDescription(content);
            const displayName = name ? (version ? `${name} (${version})` : name) : `${path.basename(path.dirname(fullPath))} (${version || 'v?'})`;
            if (!description) description = displayName;
            results.push({
                name: displayName,
                complexity: complexity || 'unknown',
                description: description,
                path: relPath,
            });
        }
    }
    return results;
}

function generateIndex() {
    if (!fs.existsSync(FULFILLERS_DIR)) {
        console.error(`Error: ${FULFILLERS_DIR} not found.`);
        process.exit(1);
    }
    const items = findSpecFiles(FULFILLERS_DIR);
    if (items.length === 0) {
        console.log('No spec.txt files found under fulfillers/');
        return;
    }
    items.sort((a, b) => a.name.localeCompare(b.name));
    const lines = items.map(item => `${item.name} | ${item.complexity} | ${item.description} | ${item.path}`);
    fs.writeFileSync(OUTPUT_FILE, lines.join('\n'), 'utf8');
    console.log(`Index written to ${OUTPUT_FILE} (${items.length} fulfillers)`);
}

generateIndex();
