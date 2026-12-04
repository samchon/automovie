import type { IAutoMovieVector3 } from "@automovie/interface";

import { mean } from "./mean";

/**
 * A finite weighted centre in three coordinates, using the scalar mean owner.
 * Parameter points: Model-local centres, each finite in all components.
 * Parameter weights: Matching finite nonnegative weights with a positive member.
 * Returns: The common centre in the points' units and space.
 * Under mean's matching-length, finite-input and
 * positive-weight conditions.
 */
export function vectorMean(
  points: readonly IAutoMovieVector3[],
  weights: readonly number[],
): IAutoMovieVector3 {
  return {
    x: mean(
      points.map((p: IAutoMovieVector3): number => p.x),
      weights,
    ),
    y: mean(
      points.map((p: IAutoMovieVector3): number => p.y),
      weights,
    ),
    z: mean(
      points.map((p: IAutoMovieVector3): number => p.z),
      weights,
    ),
  };
}
