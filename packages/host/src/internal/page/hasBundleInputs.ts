import * as fs from "node:fs";
import * as path from "node:path";

import { BUNDLE_INPUTS } from "./BUNDLE_INPUTS";
import type { IKeptBundleRecord } from "./bundleState";
import { validBundleRecord, verifyBundleState } from "./bundleState";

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
  if (!validBundleRecord(value) || !verifyBundleState(value)) return false;
  try {
    return (
      fs.readFileSync(path.join(folder, "index.js"), "utf8") === value.script
    );
  } catch {
    return false;
  }
}

/** Read the verified record of a bundle folder, or null when it is absent or damaged. */
export function readBundleInputsRecord(
  folder: string,
): IKeptBundleRecord | null {
  let value: unknown;
  try {
    value = JSON.parse(
      fs.readFileSync(path.join(folder, BUNDLE_INPUTS), "utf8"),
    );
  } catch {
    return null;
  }
  return validBundleRecord(value) && verifyBundleState(value) ? value : null;
}
