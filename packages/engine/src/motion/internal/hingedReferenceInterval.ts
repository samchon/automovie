import type { IAutoMovieQuaternion } from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineRomTolerance } from "../../rom/AutoMovieEngineRomTolerance";

/*
 * Add the reference pose's geodesic distance bound to an existing hinge branch
 * bound.
 * Parameter reference: The reference upper rotation, or null for a lower-only
 * reference.
 * Parameter weight: The nonnegative reference weight used by the candidate score.
 * Returns: A reader of a branch's bound in the same units and arithmetic order
 * as the branch score, by the branch's nonnegative lower bound from its other
 * score terms, the upper joint rotation on the branch and the lower joint's
 * constant distance to its reference, in degrees.
 */
export function prepareHingedReferenceInterval(
  reference: Reference,
  weight: number,
): (
  geometric: IntervalBound,
  upper: UpperRotation,
  lower: number,
) => IntervalBound {
  if (reference === null)
    return (
      geometric: IntervalBound,
      _upper: UpperRotation,
      lower: number,
    ): IntervalBound => {
      const added: number = weight * lower;
      return (low: number, high: number): number =>
        geometric(low, high) + added;
    };
  return (
    geometric: IntervalBound,
    upper: UpperRotation,
    lower: number,
  ): IntervalBound =>
    (low: number, high: number): number => {
      const middle: number = (low + high) / 2;
      const distance: number =
        (AutoMovieEngineQuaternion.angleAfterNormalize(
          upper(middle),
          reference,
        ) *
          180) /
        Math.PI;
      const minimum: number = Math.max(
        0,
        distance - (high - low) / 2 - AutoMovieEngineRomTolerance,
      );
      return geometric(low, high) + weight * (minimum + lower);
    };
}

/*
 * Lower bound over a closed swivel interval in degrees.
 */
type IntervalBound = (low: number, high: number) => number;

/*
 * The branch's upper orientation at a swivel angle in degrees.
 */
type UpperRotation = (swivel: number) => IAutoMovieQuaternion;

/*
 * A missing upper reference gives zero upper reference cost.
 */
type Reference = IAutoMovieQuaternion | null;
