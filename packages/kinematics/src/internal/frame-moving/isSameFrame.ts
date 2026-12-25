import type { IAutoMovieResolvedFrame } from "@automovie/interface";

/**
 * Whether two frames are read by the same rule from the same bodies.
 *
 * Each statement has a frame of its own, also where two name one place, so the objects tell
 * nothing.
 */
export function isSameFrame(
  a: IAutoMovieResolvedFrame,
  b: IAutoMovieResolvedFrame,
): boolean {
  return isSame(a, b);
}

function isSame(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (
    typeof a !== "object" ||
    typeof b !== "object" ||
    a === null ||
    b === null
  )
    return false;
  const [own, other]: readonly [ReadonlyMap<string, unknown>, ReadonlyMap<string, unknown>] = [
    new Map(Object.entries(a)),
    new Map(Object.entries(b)),
  ];
  return own.size === other.size &&
    [...own].every(([key, value]) => other.has(key) && isSame(value, other.get(key)));
}
