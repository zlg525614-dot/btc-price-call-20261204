import { chmodSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

const OUTPUT_PATH: string = "/output/entry.txt";
const MIN_CHARS: number = 1;
const MAX_CHARS: number = 280;

const ENTRY_TEXT: string =
  "BTC/USD: $53,700 at 14:00 UTC on 5 December 2026 (21:00 WIB). NSA post-quantum news panic drove Dec 3's $6,979 drop to $51,956, purging $2.64B leverage (F&G 6). $52k held, spot $52.2k: 25% retrace, capped by $1.39B 5d ETF outflows. Wrong if $52k breaks or ETF inflows return.";

function validateEntry(text: string): Uint8Array {
  if (typeof text !== "string") {
    throw new Error("Entry must be a string.");
  }

  if (text.trim().length === 0) {
    throw new Error("Entry must not be empty or whitespace-only.");
  }

  const codePointCount: number = Array.from(text).length;
  if (codePointCount < MIN_CHARS || codePointCount > MAX_CHARS) {
    throw new Error(
      `Entry length (${codePointCount} chars) must be between ${MIN_CHARS} and ${MAX_CHARS}.`,
    );
  }

  if (text.length < MIN_CHARS || text.length > MAX_CHARS) {
    throw new Error(
      `Entry UTF-16 length (${text.length}) must be between ${MIN_CHARS} and ${MAX_CHARS}.`,
    );
  }

  // Reject lone UTF-16 surrogates and confirm strict UTF-8 round-trip validity.
  for (let i = 0; i < text.length; i += 1) {
    const unit: number = text.charCodeAt(i);
    if (unit >= 0xd800 && unit <= 0xdbff) {
      const next: number = text.charCodeAt(i + 1);
      if (Number.isNaN(next) || next < 0xdc00 || next > 0xdfff) {
        throw new Error("Entry contains an unpaired high surrogate.");
      }
      i += 1;
    } else if (unit >= 0xdc00 && unit <= 0xdfff) {
      throw new Error("Entry contains an unpaired low surrogate.");
    }
  }

  const bytes: Uint8Array = new TextEncoder().encode(text);
  const decoded: string = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  if (decoded !== text) {
    throw new Error("Entry failed strict UTF-8 round-trip validation.");
  }

  if (!text.includes("14:00 UTC on 5 December 2026")) {
    throw new Error("Entry must explicitly name the target timestamp.");
  }

  return bytes;
}

function main(): void {
  const bytes: Uint8Array = validateEntry(ENTRY_TEXT);
  mkdirSync(dirname(OUTPUT_PATH), { recursive: true });
  writeFileSync(OUTPUT_PATH, bytes, { mode: 0o644 });
  chmodSync(OUTPUT_PATH, 0o644);
}

main();
