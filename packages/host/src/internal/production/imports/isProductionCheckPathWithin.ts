import * as path from "node:path";

/**
 * Test whether a candidate is the directory or lies beneath it.
 *
 * `path.relative` applies the platform's case, separator and drive rules, so a
 * path on another Windows drive comes back absolute and an escape starts with
 * a `..` segment. A name that merely begins with `..` stays inside. The caller
 * chooses whether to compare lexical or real paths; checks before and after
 * `realpath` must both pass where a link can redirect the file.
 */
export function isProductionCheckPathWithin(
  directory: string,
  candidate: string,
): boolean {
  const relative: string = path.relative(directory, candidate);
  return (
    !path.isAbsolute(relative) &&
    relative !== ".." &&
    !relative.startsWith(`..${path.sep}`)
  );
}
