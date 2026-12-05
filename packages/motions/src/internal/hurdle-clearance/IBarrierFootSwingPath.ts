import type { IAutoMovieMotionHumanFoot } from "@automovie/interface";

/** The world-space take-off, clearance and landing frames of a foot swing. */
export interface IBarrierFootSwingPath {
  /**
   * The placement the swing leaves.
   */
  from: IAutoMovieMotionHumanFoot.IPlacement;

  /**
   * The placement the swing passes at its middle: the ankle there and the
   * foot's rotation.
   */
  over: IAutoMovieMotionHumanFoot.IPlacement;

  /**
   * The placement the swing reaches.
   */
  to: IAutoMovieMotionHumanFoot.IPlacement;
}
