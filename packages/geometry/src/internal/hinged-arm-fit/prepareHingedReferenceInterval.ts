import type { IAutoMovieQuaternion } from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryRomTolerance } from "../../rom/AutoMovieGeometryRomTolerance";
import type { HingedIntervalBound } from "./HingedIntervalBound";
import type { HingedUpperRotation } from "./HingedUpperRotation";

/**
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
  reference: IAutoMovieQuaternion | null,
  weight: number,
): (
  geometric: HingedIntervalBound,
  upper: HingedUpperRotation,
  lower: number,
) => HingedIntervalBound {
  if (reference === null)
    return (
      geometric: HingedIntervalBound,
      _upper: HingedUpperRotation,
      lower: number,
    ): HingedIntervalBound => {
    const added: number = weight * lower;
    return (low: number, high: number): number =>
        geometric(low, high) + added;
  };
  return (
    geometric: HingedIntervalBound,
    upper: HingedUpperRotation,
    lower: number,
  ): HingedIntervalBound =>
    (low: number, high: number): number => {
      const middle: number = (low + high) / 2;
      const distance: number =
        (AutoMovieGeometryQuaternion.angleAfterNormalize(
          upper(middle),
          reference,
        ) *
          180) /
        Math.PI;
      const minimum: number = Math.max(
        0,
        distance - (high - low) / 2 - AutoMovieGeometryRomTolerance,
      );
      return geometric(low, high) + weight * (minimum + lower);
    };
}
