import { Minimatch } from "minimatch";

/**
 * Prepare whether a package publishes a file. An exclusion can match a
 * declaration or any enclosing directory. Each glob compiles once for the
 * manifest, so inspecting one more file costs only its matches.
 */
export function prepareSdkShipped(
  files: readonly string[],
): (file: string) => boolean {
  const literals: string[] = [];
  const globs: Minimatch[] = [];
  for (const entry of files) {
    if (!entry.startsWith("!")) continue;
    const pattern: string = entry.slice(1);
    if (/[?*[{]/u.test(pattern))
      for (const glob of [pattern, pattern + "/**"])
        globs.push(new Minimatch(glob, {
          nocomment: true,
          nonegate: true,
          platform: "linux",
        }));
    else literals.push(pattern);
  }
  return (file: string): boolean =>
    !literals.some((literal: string): boolean =>
      file === literal || file.startsWith(literal + "/")) &&
    !globs.some((glob: Minimatch): boolean => glob.match(file));
}
