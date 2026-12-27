import * as path from "node:path";

import { readFileState } from "./readFileState";

/**
 * Read the state of the files that a bundle was made from.
 *
 * esbuild also reads the `package.json` and `tsconfig.json` of the folders above
 * a source and lists neither among its inputs. Both are read here for every
 * folder on the way up, absent ones too, so that a new one is seen.
 *
 * @param files The bundle's inputs, by their full paths.
 * @param started When the bundling began, in Unix milliseconds.
 * @returns The state of each file, or `null` when one changed since the bundling
 *   began, because it may then be newer than the bundle. Two seconds before that
 *   count too, because a file system may round a time by as much (FAT).
 */
export function readBundleInputs(
  files: readonly string[],
  started: number,
): Record<string, string | null> | null {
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
  const states: Record<string, string | null> = {};
  for (const file of new Set([...files, ...settings])) {
    const state: string | null | undefined = readFileState(
      file,
      started - 2000,
    );
    if (state === undefined) return null;
    states[file] = state;
  }
  return states;
}
