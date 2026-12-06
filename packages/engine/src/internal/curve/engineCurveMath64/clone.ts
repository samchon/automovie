import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Copy a vector's first three components. */
export function clone(a: readonly number[]): AutoMovieVector3Tuple {
  return [a[0]!, a[1]!, a[2]!];
}
