import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Return the right-handed cross product of two three-component array-like vectors.
 *
 * Reads indices 0, 1 and 2 of each operand into a fresh tuple.
 */
export function cross(
  a: ArrayLike<number>,
  b: ArrayLike<number>,
): AutoMovieVector3Tuple {
  return [
    a[1]! * b[2]! - a[2]! * b[1]!,
    a[2]! * b[0]! - a[0]! * b[2]!,
    a[0]! * b[1]! - a[1]! * b[0]!,
  ];
}
