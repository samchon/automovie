import * as fs from "node:fs";
import * as path from "node:path";

import { matches } from "./matches.ts";

/** Independently select source files under `src` by the configured patterns. */
export function selectedFiles(home: string, patterns: readonly string[]): string[] {
  const files: string[] = [];
  const walk = (directory: string, relative: string): void => {
    if (!fs.existsSync(directory)) return;
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const next = relative.length === 0 ? entry.name : `${relative}/${entry.name}`;
      const full = path.join(directory, entry.name);
      if (entry.isDirectory()) walk(full, next);
      else if (/\.[cm]?tsx?$/u.test(entry.name) && matches(patterns, next)) files.push(next);
    }
  };
  walk(path.join(home, "src"), "");
  return files.sort();
}

