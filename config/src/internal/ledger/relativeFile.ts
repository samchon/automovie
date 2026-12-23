import * as path from "node:path";

/** Name a file by its path from the package, with forward slashes. */
export function relativeFile(root: string, file: string): string {
  return path.relative(root, file).replaceAll("\\", "/");
}
