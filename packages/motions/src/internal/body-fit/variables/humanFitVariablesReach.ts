import type { IAutoMovieMotionHumanJacobian } from "@automovie/interface";

import { STEP } from "./human-fit-variables-reach/STEP";

/**
 * A variable's step in the widest trust region, in its own unit: the most
 * `bounds` lets it move at a radius of one.
 * Parameter v: The variable.
 * Returns: The step, metres or degrees.
 */
export function humanFitVariablesReach(
  v: IAutoMovieMotionHumanJacobian.IVariable,
): number {
  return v.kind === "place" ? STEP[0] : STEP[1];
}
