import type { IAutoMovieVector3 } from "@automovie/interface";

import { meanArchetypeMassArithmetic } from "./meanArchetypeMassArithmetic";

/**
 * A finite weighted centre in three coordinates, using the scalar mean owner.
 *
 * @param points Model-local centres, each finite in all components.
 * @param weights Matching finite nonnegative weights with a positive member.
 * @returns The common centre in the points' units and space.
 * @throws {Error} Under the mean's matching-length, finite-input and
 *   positive-weight conditions.
 */
export function vectorMeanArchetypeMassArithmetic(
  points: readonly IAutoMovieVector3[],
  weights: readonly number[],
): IAutoMovieVector3 {
  return {
    x: meanArchetypeMassArithmetic(
      points.map((p: IAutoMovieVector3): number => p.x),
      weights,
    ),
    y: meanArchetypeMassArithmetic(
      points.map((p: IAutoMovieVector3): number => p.y),
      weights,
    ),
    z: meanArchetypeMassArithmetic(
      points.map((p: IAutoMovieVector3): number => p.z),
      weights,
    ),
  };
}
