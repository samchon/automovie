import fs from "node:fs";
import path from "node:path";

import type { IFileSelection } from "./IFileSelection";
import { compareReadingOrder } from "./compareReadingOrder";
import { createFileSelection } from "./createFileSelection";

/**
 * List the files that patterns select below a folder, in reading order.
 *
 * A folder no pattern can reach is never opened. Links are followed, except
 * one that leads back to a folder it lies in. A missing folder holds no file.
 *
 * @param root The absolute folder the patterns start from.
 * @param patterns Ordered patterns with `/` separators.
 * @returns Paths from `root` with `/` separators.
 * @throws When a reachable folder cannot be read.
 */
export function selectFiles(
  root: string,
  patterns: readonly string[],
): string[] {
  if (!fs.existsSync(root)) return [];
  const selection: IFileSelection = createFileSelection(patterns);
  const selected: string[] = [];
  const linked: Set<string> = new Set();
  function walk(folder: string): void {
    const location: string = path.join(root, folder);
    let locationReal: string | undefined;
    for (const entry of fs.readdirSync(location, { withFileTypes: true })) {
      const relative: string =
        folder === "" ? entry.name : `${folder}/${entry.name}`;
      const enters: boolean = selection.enters(relative);
      const matches: boolean = selection.matches(relative);
      if (!enters && !matches) continue;
      if (!entry.isSymbolicLink()) {
        if (entry.isFile() && matches) selected.push(relative);
        else if (entry.isDirectory() && enters) walk(relative);
        continue;
      }
      const target: string = path.join(location, entry.name);
      const status: fs.Stats | undefined = fs.statSync(target, {
        throwIfNoEntry: false,
      });
      if (status?.isFile() && matches) selected.push(relative);
      else if (status?.isDirectory() && enters) {
        const real: string = fs.realpathSync(target);
        locationReal ??= fs.realpathSync(location);
        const inside: string = path.relative(real, locationReal);
        const loops: boolean =
          linked.has(real) ||
          (inside.split(path.sep)[0] !== ".." && !path.isAbsolute(inside));
        if (!loops) {
          linked.add(real);
          try {
            walk(relative);
          } finally {
            linked.delete(real);
          }
        }
      }
    }
  }
  walk("");
  return selected.sort(compareReadingOrder);
}
