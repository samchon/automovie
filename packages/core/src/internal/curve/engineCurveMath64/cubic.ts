import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Evaluate a four-coefficient cubic Bernstein at `t`. */
export function cubic(
  a: readonly AutoMovieVector3Tuple[],
  t: number,
): AutoMovieVector3Tuple {
  return [0, 1, 2].map(
    (k: number): number =>
      (1 - t) ** 3 * a[0]![k]! +
      3 * (1 - t) ** 2 * t * a[1]![k]! +
      3 * (1 - t) * t * t * a[2]![k]! +
      t ** 3 * a[3]![k]!,
  ) as AutoMovieVector3Tuple;
}
