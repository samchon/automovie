import type { IAutoMovieMotionHumanJacobian } from "@automovie/interface";

import { WEIGHT } from "./human-fit-variables-weight/WEIGHT";

/**
 * A variable's weight in the objective.
 * Parameter v: The variable.
 * Returns: The weight, per square of the variable's own unit.
 */
export function humanFitVariablesWeight(
  v: IAutoMovieMotionHumanJacobian.IVariable,
): number {
  return v.kind === "place"
    ? WEIGHT[0]
    : v.kind === "heading"
      ? WEIGHT[1]
      : WEIGHT[2];
}
