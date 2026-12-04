import type { AutoMovieVector3Tuple } from "@automovie/interface";

export function derivative(
  a: readonly AutoMovieVector3Tuple[],
  t: number,
  dy: number,
): AutoMovieVector3Tuple {
  return [0, 1, 2].map(
    (k: number): number =>
      (3 / dy) *
      ((1 - t) ** 2 * (a[1]![k]! - a[0]![k]!) +
        2 * (1 - t) * t * (a[2]![k]! - a[1]![k]!) +
        t * t * (a[3]![k]! - a[2]![k]!)),
  ) as AutoMovieVector3Tuple;
}
