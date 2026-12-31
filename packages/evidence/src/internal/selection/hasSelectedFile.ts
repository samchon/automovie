import type fs from "node:fs";

import { visitSelectedFiles } from "./visitSelectedFiles";

/** Check presence without sorting. Still propagate errors from later folders. */
export function hasSelectedFile(
  root: string,
  patterns: readonly string[],
  readDirectory?: (folder: string) => fs.Dirent[],
): boolean {
  let found = false;
  visitSelectedFiles(root, patterns, () => {
    found = true;
  }, readDirectory);
  return found;
}
