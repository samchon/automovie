import fs from "node:fs";
import path from "node:path";

import type { IFileSelection } from "./IFileSelection";
import { createFileSelection } from "./createFileSelection";

/** Visit every match, including after the first so an unreadable folder still fails. */
export function visitSelectedFiles(
  root: string,
  patterns: readonly string[],
  visit: (file: string) => void,
  directories?: Map<string, fs.Dirent[]>,
): void {
  if (!fs.existsSync(root)) return;
  const selection: IFileSelection = createFileSelection(patterns);
  const linked: Set<string> = new Set();
  function walk(folder: string): void {
    const location: string = path.join(root, folder);
    let locationReal: string | undefined;
    let entries = directories?.get(location);
    if (entries === undefined) {
      entries = fs.readdirSync(location, { withFileTypes: true });
      directories?.set(location, entries);
    }
    for (const entry of entries) {
      const relative: string =
        folder === "" ? entry.name : `${folder}/${entry.name}`;
      if (!entry.isSymbolicLink()) {
        if (entry.isFile()) {
          if (selection.matches(relative)) visit(relative);
        } else if (entry.isDirectory() && selection.enters(relative)) walk(relative);
        continue;
      }
      const enters = selection.enters(relative);
      const matches = selection.matches(relative);
      if (!enters && !matches) continue;
      const target: string = path.join(location, entry.name);
      const status: fs.Stats | undefined = fs.statSync(target, {
        throwIfNoEntry: false,
      });
      if (status?.isFile() && matches) visit(relative);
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
}
