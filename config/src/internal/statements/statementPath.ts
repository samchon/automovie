import { decodeFilePath } from "./decodeFilePath.ts";

/** A path relative to the package root, with forward slashes. */
export function statementPath(file: string, root: string): string {
  const path: string = decodeFilePath(file);
  const base: string = decodeFilePath(root).replace(/\/?$/, "/");
  return path.toLowerCase().startsWith(base.toLowerCase()) ? path.slice(base.length) : path;
}
