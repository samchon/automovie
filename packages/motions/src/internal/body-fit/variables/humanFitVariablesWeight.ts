import type { IAutoMovieMotionHumanJacobian } from "@automovie/interface";

/**
 * A variable's weight in the objective.
 * Parameter v: The variable.
 * Returns: The weight, per square of the variable's own unit.
 */
export function humanFitVariablesWeight(v: IAutoMovieMotionHumanJacobian.IVariable): number {
  return v.kind === "place"
    ? WEIGHT[0]
    : v.kind === "heading"
      ? WEIGHT[1]
      : WEIGHT[2];
}

/**
 * A place's weight per square metre, a heading's per square degree and a
 * joint's per square degree.
 */
const WEIGHT: readonly [number, number, number] = [1e4, 2, 1];
