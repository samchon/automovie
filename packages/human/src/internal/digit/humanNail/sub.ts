import type { AutoMovieVector3Tuple } from "@automovie/interface";

export function sub(
  a: readonly number[],
  b: readonly number[],
): AutoMovieVector3Tuple {
  return [a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!];
}
