import * as fs from "node:fs";

/**
 * Read the size and times of a file, which any edit changes, or `null` where no
 * file stands.
 *
 * @param before Unix milliseconds. A file that changed at or after them has no
 *   settled state, and gives `undefined`.
 */
export function readFileState(
  file: string,
  before: number = Infinity,
): string | null | undefined {
  const state: fs.BigIntStats | undefined = fs.statSync(file, {
    bigint: true,
    throwIfNoEntry: false,
  });
  if (state?.isFile() !== true) return null;
  if (Number(state.mtimeMs) >= before || Number(state.ctimeMs) >= before)
    return undefined;
  return `${state.size}:${state.mtimeNs}:${state.ctimeNs}`;
}
