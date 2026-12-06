import type { IAutoMovieMotionHumanJacobian } from "@automovie/interface";

/**
 * A variable the correction may move, and whether it may at a ratio of the
 * plan.
 */
export interface IMovable {
  variable: IAutoMovieMotionHumanJacobian.IVariable;
  open: (ratio: number) => boolean;
}
