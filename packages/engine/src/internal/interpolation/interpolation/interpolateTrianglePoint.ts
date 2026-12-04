import { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieEngineVector3 } from "../../../math/AutoMovieEngineVector3";
import { adjacentFloat64 } from "../../binary64/binary64Operations";

/**
 * A represented triangle seat from three admitted barycentric coefficients.
 * The coefficient sum's outward addition enclosure must contain one; negative
 * or wrong-sized inputs refuse. Producer coefficients round, so exact
 * rational equality is not required. Coefficients are not renormalized: the
 * established three multiply/add source seat remains bit-identical.
 * Attachment registration accounts for its represented departure from the
 * ideal plane. Current geometry and seating consume the same multiplication
 * order. Points and weights remain caller-owned and the returned metre vector
 * is owned.
 */
export function interpolateTrianglePoint(
  points: readonly IAutoMovieVector3[],
  weights: readonly number[],
): IAutoMovieVector3 {
  if (
    points.length !== 3 ||
    weights.length !== 3 ||
    weights.some((w: number): boolean => w < 0)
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
  if (low > 1 || high < 1)
    throw new Error(
      "Triangle seating weights need a represented unit-sum enclosure.",
    );
  const point: IAutoMovieVector3 = points.reduce(
    (
      sum: IAutoMovieVector3,
      p: IAutoMovieVector3,
      at: number,
    ): IAutoMovieVector3 =>
      AutoMovieEngineVector3.add(
        sum,
        AutoMovieEngineVector3.scale(p, weights[at]),
      ),
    AutoMovieEngineVector3.create(),
  );
  return point;
}
