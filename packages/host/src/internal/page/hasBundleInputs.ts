import * as fs from "node:fs";
import * as path from "node:path";

import { BUNDLE_INPUTS } from "./BUNDLE_INPUTS";
import { bundleState } from "./bundleState";

/**
 * Whether every file that a bundle was made from stands as `recordBundleInputs`
 * found it. A bundle without a whole, sealed record has none, for its run ended
 * early or the record is damaged.
 */
export function hasBundleInputs(folder: string): boolean {
  let value: unknown;
  try {
    value = JSON.parse(
      fs.readFileSync(path.join(folder, BUNDLE_INPUTS), "utf8"),
    );
  } catch {
    return false;
  }
  if (!bundleState.validBundleRecord(folder, value) || !bundleState.verifyBundleState(value)) return false;
  try {
    return (
      fs.readFileSync(path.join(folder, "index.js"), "utf8") === value.script
    );
  } catch {
    return false;
  }
}
