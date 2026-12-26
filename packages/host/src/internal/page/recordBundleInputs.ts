import * as fs from "node:fs";
import * as path from "node:path";

import { BUNDLE_INPUTS } from "./BUNDLE_INPUTS";
import { readFileState } from "./readFileState";

/**
 * Record beside a bundle the state of the files that it was made from, for
 * `hasBundleInputs`.
 *
 * esbuild also reads the `package.json` and `tsconfig.json` of the folders above
 * a source and lists neither among its inputs. Both are recorded here for every
 * folder on the way up, absent ones too, so that a new one is seen.
 *
 * @param folder The folder that holds the bundle.
 * @param files The bundle's inputs, by their full paths.
 * @param started When the bundling began, in Unix milliseconds.
 * @returns Whether the record stands. A file that changed since the bundling began
 *   may be newer than the bundle, which then belongs to its run alone. Two seconds
 *   before that count too, because a file system may round a time by as much (FAT).
 */
export function recordBundleInputs(
  folder: string,
  files: readonly string[],
  started: number,
): boolean {
  const settings: Set<string> = new Set();
  const folders: Set<string> = new Set();
  for (const file of files)
    for (
      let above: string = path.dirname(file);
      !folders.has(above);
      above = path.dirname(above)
    ) {
      folders.add(above);
      settings.add(path.join(above, "package.json"));
      settings.add(path.join(above, "tsconfig.json"));
    }
  const record: string = path.join(folder, BUNDLE_INPUTS);
  const states: Record<string, string | null> = {};
  for (const file of new Set([...files, ...settings])) {
    const state: string | null | undefined = readFileState(file, started - 2000);
    if (state === undefined) {
      fs.rmSync(record, { force: true });
      return false;
    }
    states[file] = state;
  }
  fs.writeFileSync(record, JSON.stringify(states));
  return true;
}
