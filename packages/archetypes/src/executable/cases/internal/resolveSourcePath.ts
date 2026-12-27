import { posix } from "node:path";

/**
 * Path of the file that a relative specifier names, a folder standing for its
 * `index.ts`.
 *
 * @returns `null` for another package or a missing file.
 */
export function resolveSourcePath(
  exists: (path: string) => boolean,
  from: string,
  specifier: string,
): string | null {
  if (!specifier.startsWith(".")) return null;
  const base: string = posix.join(posix.dirname(from), specifier);
  return [`${base}.ts`, `${base}/index.ts`].find(exists) ?? null;
}
