import type { AutoMovieVector3Tuple } from "@automovie/interface";

export function clone(a: readonly number[]): AutoMovieVector3Tuple {
  return [a[0]!, a[1]!, a[2]!];
}
