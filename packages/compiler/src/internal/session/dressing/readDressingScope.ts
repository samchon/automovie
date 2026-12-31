import type { IAutoMovieCompilerOwner } from "@automovie/interface";

/**
 * Read each nearer absence before depending on an ancestor. An explicit
 * address, including the empty root address, selects exactly one scope.
 */
export function readDressingScope<Value>(
  local: readonly IAutoMovieCompilerOwner[],
  explicit: readonly IAutoMovieCompilerOwner[] | undefined,
  read: (scope: readonly IAutoMovieCompilerOwner[]) => Value | undefined,
): Value | undefined {
  if (explicit !== undefined) return read(explicit);
  for (let length: number = local.length; length >= 0; --length) {
    const value: Value | undefined = read(local.slice(0, length));
    if (value !== undefined) return value;
  }
  return undefined;
}
