import path from "node:path";

/** A package exclusion can match a declaration or any enclosing directory. */
export function sdkShipped(files: readonly string[], file: string): boolean {
  for (const entry of files) {
    if (!entry.startsWith("!")) continue;
    const pattern: string = entry.slice(1);
    if (!/[?*[{]/u.test(pattern)) {
      if (file === pattern || file.startsWith(pattern + "/")) return false;
      continue;
    }
    if (path.posix.matchesGlob(file, pattern) ||
        path.posix.matchesGlob(file, pattern + "/**")) return false;
  }
  return true;
}
