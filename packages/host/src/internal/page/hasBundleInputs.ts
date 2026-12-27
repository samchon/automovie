import * as fs from "node:fs";
import * as path from "node:path";

import { BUNDLE_INPUTS } from "./BUNDLE_INPUTS";
import { readFileState } from "./readFileState";

/**
 * Whether every file that a bundle was made from stands as `recordBundleInputs`
 * found it. A bundle without a whole record has none, for its run ended early.
 */
export function hasBundleInputs(folder: string): boolean {
  let states: Record<string, string | null>;
  try {
    states = JSON.parse(
      fs.readFileSync(path.join(folder, BUNDLE_INPUTS), "utf8"),
    );
  } catch {
    return false;
  }
  return Object.entries(states).every(
    ([file, state]): boolean => readFileState(file) === state,
  );
}
