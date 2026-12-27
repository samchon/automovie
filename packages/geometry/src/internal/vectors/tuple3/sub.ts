import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Return the component-wise difference `a - b` of two three-component array-like vectors. */
export function sub(
  a: ArrayLike<number>,
  b: ArrayLike<number>,
): AutoMovieVector3Tuple {
  return [a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!];
}
