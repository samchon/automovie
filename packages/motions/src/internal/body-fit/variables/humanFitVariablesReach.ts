import type { IAutoMovieMotionHumanJacobian } from "@automovie/interface";

/**
 * A variable's step in the widest trust region, in its own unit: the most
 * `bounds` lets it move at a radius of one.
 * Parameter v: The variable.
 * Returns: The step, metres or degrees.
 */
export function humanFitVariablesReach(v: IAutoMovieMotionHumanJacobian.IVariable): number {
  return v.kind === "place" ? STEP[0] : STEP[1];
}

/**
 * How far one step may move a variable, metres or degrees: the
 * linearisation's widest trust region.
 */
const STEP: readonly [number, number] = [0.08, 12];
