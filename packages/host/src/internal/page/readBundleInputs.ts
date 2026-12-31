import * as fs from "node:fs";
import * as path from "node:path";

import { readFileState } from "./readFileState";

/**
 * Read the state of the files that a bundle was made from.
 *
 * esbuild also reads the `package.json` and `tsconfig.json` of the folders above
 * a source and lists neither among its inputs. Both are read here for every
 * folder on the way up, absent ones too, so that a new one is seen. Linked
 * sources contribute the settings of their resolved target folders as well.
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
  function above(file: string): void {
    for (
      let current: string = path.dirname(file);
      !folders.has(current);
      current = path.dirname(current)
    ) {
      folders.add(current);
      settings.add(path.join(current, "package.json"));
      settings.add(path.join(current, "tsconfig.json"));
      if (path.dirname(current) === current) break;
    }
  }
  for (const file of files) {
    above(file);
    try {
      above(fs.realpathSync(file));
    } catch {
      try {
        above(path.join(fs.realpathSync(path.dirname(file)), path.basename(file)));
      } catch {
        // A file and its folder that are absent keep only their lexical path.
      }
    }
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
