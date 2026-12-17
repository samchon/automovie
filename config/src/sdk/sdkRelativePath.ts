import path from "node:path";

/** Use the same package-relative names in manifest comparisons on every host. */
export function sdkRelativePath(directory: string, file: string): string {
  return path.relative(directory, file).split(path.sep).join("/");
}
