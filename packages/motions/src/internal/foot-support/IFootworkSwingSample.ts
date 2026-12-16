import type { IAutoMovieMotionHumanFoot } from "@automovie/interface";

/** Horizontal interpolation and lift before observing any material sole point. */
export interface IFootworkSwingSample extends IAutoMovieMotionHumanFoot.IPlacement {
  travel: number;
  lift: number;
}
