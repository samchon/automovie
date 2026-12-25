import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { stagedCurveVariation } from "./stagedCurveVariation";

/**
 * Default rounding allowance for distinguishing a stationary staged curve from a moving one,
 * in the curve's value unit (metres or radians).
 */
const DEFAULT_TOLERANCE: number = 1e-9;

/**
 * Whether any component of a staged cubic curve departs from its initial value by more than
 * `tolerance` across its pieces and repeats.
 *
 * @param curve Staged piecewise cubic curve.
 * @param tolerance Maximum deviation still treated as stationary (default `1e-9`).
 */
export function stagedCurveVaries(
  curve: IAutoMovieStagedCurve,
  tolerance: number = DEFAULT_TOLERANCE,
): boolean {
  return stagedCurveVariation(curve) > tolerance;
}
