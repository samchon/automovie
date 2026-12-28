import type fs from "node:fs";

import { compareReadingOrder } from "./compareReadingOrder";
import { visitSelectedFiles } from "./visitSelectedFiles";

/**
 * List the files that patterns select below a folder, in reading order.
 *
 * A folder no pattern can reach is never opened. Links are followed, except
 * one that leads back to a folder it lies in. A missing folder holds no file.
 *
 * @param root The absolute folder the patterns start from.
 * @param patterns Ordered patterns with `/` separators.
 * @param directories Listings shared by selections within this request.
 * @returns Paths from `root` with `/` separators.
 * @throws When a reachable folder cannot be read.
 */
export function selectFiles(
  root: string,
  patterns: readonly string[],
  directories?: Map<string, fs.Dirent[]>,
): string[] {
  const selected: string[] = [];
  visitSelectedFiles(root, patterns, (file) => selected.push(file), directories);
  return selected.sort(compareReadingOrder);
}
