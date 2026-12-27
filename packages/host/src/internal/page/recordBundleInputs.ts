import * as fs from "node:fs";
import * as path from "node:path";

import { BUNDLE_INPUTS } from "./BUNDLE_INPUTS";
import { readBundleInputs } from "./readBundleInputs";

/**
 * Record beside a bundle the state of the files that it was made from, for
 * `hasBundleInputs`.
 *
 * @param folder The folder that holds the bundle.
 * @param files The bundle's inputs, by their full paths.
 * @param started When the bundling began, in Unix milliseconds.
 * @returns Whether the record stands. Where a file may be newer than the bundle,
 *   the bundle belongs to its run alone.
 */
export function recordBundleInputs(
  folder: string,
  files: readonly string[],
  started: number,
): boolean {
  const record: string = path.join(folder, BUNDLE_INPUTS);
  const states: Record<string, string | null> | null = readBundleInputs(
    files,
    started,
  );
  if (states === null) {
    fs.rmSync(record, { force: true });
    return false;
  }
  fs.writeFileSync(record, JSON.stringify(states));
  return true;
}
