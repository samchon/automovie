import type { IAutoMovieMotionHumanJacobian } from "@automovie/interface";

import { UNIT } from "./human-fit-variables-unit/UNIT";

/**
 * A variable's solved unit.
 * Parameter v: The variable.
 * Returns: The unit, in the variable's own.
 */
export function humanFitVariablesUnit(
  v: IAutoMovieMotionHumanJacobian.IVariable,
): number {
  return v.kind === "place" ? UNIT[0] : UNIT[1];
}
