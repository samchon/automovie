import type { IAutoMovieMotionHumanJacobian } from "@automovie/interface";

import { RESOLUTION } from "./human-fit-variables-resolution/RESOLUTION";

/**
 * A variable's resolution.
 * Parameter v: The variable.
 * Returns: The resolution, in the variable's own unit.
 */
export function humanFitVariablesResolution(
  v: IAutoMovieMotionHumanJacobian.IVariable,
): number {
  return v.kind === "place" ? RESOLUTION[0] : RESOLUTION[1];
}
