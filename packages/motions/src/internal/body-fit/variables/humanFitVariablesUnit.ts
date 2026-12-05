import type { IAutoMovieMotionHumanJacobian } from "@automovie/interface";

/**
 * A variable's solved unit.
 * Parameter v: The variable.
 * Returns: The unit, in the variable's own.
 */
export function humanFitVariablesUnit(v: IAutoMovieMotionHumanJacobian.IVariable): number {
  return v.kind === "place" ? UNIT[0] : UNIT[1];
}

/**
 * The unit a variable is solved in, in its own: a place in centimetres, an
 * angle in degrees.
 */
const UNIT: readonly [number, number] = [0.01, 1];
