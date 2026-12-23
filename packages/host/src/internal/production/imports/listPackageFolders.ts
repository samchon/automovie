import { createRequire } from "node:module";
import * as path from "node:path";

import { isProductionCheckPathWithin } from "./isProductionCheckPathWithin";

/**
 * The folders Node searches for packages from a folder, nearest first. The
 * `production` scope keeps those of the folder's own ancestors and leaves out
 * the ones the machine adds.
 */
export function listPackageFolders(
  from: string,
  scope: "process" | "production",
): string[] {
  const folders: string[] =
    createRequire(path.join(from, "package.json")).resolve.paths("package") ??
    [];
  return scope === "process"
    ? folders
    : folders.filter(
        (directory: string): boolean =>
          path.basename(directory) === "node_modules" &&
          isProductionCheckPathWithin(path.dirname(directory), from),
      );
}
