import {
  AutoMovieGeometryKinematicsOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { CENTRAL } from "./CENTRAL";
import { ONE_SIDED } from "./ONE_SIDED";

const ZERO = AutoMovieGeometryKinematicsOperations.ZERO;

/**
 * The second difference of knot positions at one knot: central inside, the
 * four-point one-sided form `(2 p0 - 5 p1 + 4 p2 - p3) / h²` at either end.
 * The knots are evenly spaced but for the last interval's rounding, which the
 * first interval's spacing stands for.
 */
export function prepareAcceleration(
  count: number,
  spacing: number,
): (
  points: readonly IAutoMovieVector3[],
) => (knot: number) => IAutoMovieVector3 {
  const inverse: number = 1 / (spacing * spacing);
  return (points: readonly IAutoMovieVector3[]) => {
    const combine = (
      weights: readonly number[],
      first: number,
      direction: 1 | -1,
    ): IAutoMovieVector3 =>
      AutoMovieGeometryVector3.scale(
        weights.reduce(
          (
            sum: IAutoMovieVector3,
            weight: number,
            offset: number,
          ): IAutoMovieVector3 =>
            AutoMovieGeometryVector3.addScaled(
              sum,
              points[first + direction * offset]!,
              weight,
            ),
          ZERO,
        ),
        inverse,
      );
    return (knot: number): IAutoMovieVector3 => {
      if (knot === 0) return combine(ONE_SIDED, 0, 1);
      if (knot === count) return combine(ONE_SIDED, count, -1);
      return combine(CENTRAL, knot - 1, 1);
    };
  };
}
