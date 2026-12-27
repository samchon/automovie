import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { squareOf } from "../../scalar-arithmetic/squareOf";

/**
 * Evaluate a cubic's derivative per chart unit.
 *
 * Divides by the chart width `dy`, which must be nonzero. Adds no admission.
 */
export function derivative(
  a: readonly AutoMovieVector3Tuple[],
  t: number,
  dy: number,
): AutoMovieVector3Tuple {
  return [0, 1, 2].map(
    (k: number): number =>
      (3 / dy) *
      (squareOf(1 - t) * (a[1]![k]! - a[0]![k]!) +
        2 * (1 - t) * t * (a[2]![k]! - a[1]![k]!) +
        t * t * (a[3]![k]! - a[2]![k]!)),
  ) as AutoMovieVector3Tuple;
}
