import { IAutoMovieVector3 } from "@automovie/interface";

import { adjacentFloat64 } from "../../binary64/binary64Operations";
import { add } from "../../vectors/vector3/add";
import { create } from "../../vectors/vector3/create";
import { scale } from "../../vectors/vector3/scale";

/**
 * Seat a point on a triangle by three barycentric weights, in metres.
 *
 * The weights' outward-rounded sum must enclose one, so producer rounding is
 * admitted; they are not renormalized, keeping the seat bit-identical to the
 * geometry's multiply/add order. The returned vector is fresh.
 *
 * @throws {Error} When there are not three points and three nonnegative
 *   weights, or their sum's enclosure misses one.
 */
export function interpolateTrianglePoint(
  points: readonly IAutoMovieVector3[],
  weights: readonly number[],
): IAutoMovieVector3 {
  if (
    points.length !== 3 ||
    weights.length !== 3 ||
    weights.some((w: number): boolean => !(w >= 0) || !Number.isFinite(w))
  )
    throw new Error(
      "Triangle seating requires three points and nonnegative weights.",
    );
  let low: number = 0,
    high: number = 0;
  for (const weight of weights) {
    low = adjacentFloat64(low + weight, false);
    high = adjacentFloat64(high + weight, true);
  }
  if (!(low <= 1 && high >= 1))
    throw new Error(
      "Triangle seating weights need a represented unit-sum enclosure.",
    );
  const point: IAutoMovieVector3 = points.reduce(
    (
      sum: IAutoMovieVector3,
      p: IAutoMovieVector3,
      at: number,
    ): IAutoMovieVector3 =>
      add(
        sum,
        scale(p, weights[at]),
      ),
    create(),
  );
  return point;
}
