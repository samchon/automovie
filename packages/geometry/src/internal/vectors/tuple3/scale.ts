import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Multiply the first three components of an array-like vector by a scalar. */
export function scale(
  a: ArrayLike<number>,
  k: number,
): AutoMovieVector3Tuple {
  return [a[0]! * k, a[1]! * k, a[2]! * k];
}
