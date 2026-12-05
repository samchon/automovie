import type { IAutoMovieMotionHumanJacobian } from "@automovie/interface";

import { humanFitVariablesReach } from "./humanFitVariablesReach";
import { humanFitVariablesUnit } from "./humanFitVariablesUnit";

/**
 * Whether a step, in solved units, reached the edge of its trust region.
 * Parameter variables: The variables.
 * Returns: The reader of whether some variable moved to within a hundredth of
 * its reach, from the step and the region's share of its widest.
 */
export function prepareHumanFitVariablesEdge(
  variables: readonly IAutoMovieMotionHumanJacobian.IVariable[],
): (moved: Float64Array, radius: number) => boolean {
  const edges = variables.map((v: IAutoMovieMotionHumanJacobian.IVariable) => ({
    unit: humanFitVariablesUnit(v),
    reach: 0.99 * humanFitVariablesReach(v),
  }));
  return (moved: Float64Array, radius: number): boolean =>
    edges.some(
      ({ unit, reach }, i: number): boolean =>
        Math.abs(moved[i]! * unit) >= reach * radius,
    );
}
