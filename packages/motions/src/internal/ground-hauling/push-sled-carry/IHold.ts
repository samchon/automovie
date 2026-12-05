import type { IAutoMovieMotionHumanHand, IAutoMovieVector3 } from "@automovie/interface";

/**
 * The wrist and elbow hint a hand takes at a load's handle.
 */
export interface IHold {
  /**
   * World wrist position in metres and rest-relative hand rotation.
   */
  wrist: IAutoMovieMotionHumanHand.IWrist;

  /**
   * World elbow hint, metres.
   */
  bend: IAutoMovieVector3;
}
