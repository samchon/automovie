import type { IAutoMovieMotionHumanLeanInto } from "@automovie/interface";

/** The standing shoulder admits every point on the fixed wrist segment. */
export interface IPreparedStrokeLean extends IAutoMovieMotionHumanLeanInto.ILean {
  readonly uprightStroke: boolean;
}
