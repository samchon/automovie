import type { IAutoMovieMotionHumanJacobian } from "@automovie/interface";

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

/**
 * A variable's resolution, metres or degrees: a change under it is no change
 * of the posture a film shows.
 */
const RESOLUTION: readonly [number, number] = [0.002, 0.25];
