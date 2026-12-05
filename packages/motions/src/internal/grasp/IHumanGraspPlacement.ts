import type { IAutoMovieMotionHumanHand } from "@automovie/interface";

/**
 * The wrist frame and the nonnegative angle cost before any arm fit.
 */
export interface IHumanGraspPlacement {
  turn: number;
  tilt: number;
  wrist: IAutoMovieMotionHumanHand.IWrist;
  preference: number;
}
