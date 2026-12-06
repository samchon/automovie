import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/**
 * An arm's bones and its joints at clinical zero.
 */
export interface IWalkPoleFrameArm {
  /**
   * The hand.
   */
  hand: "leftHand" | "rightHand";

  /**
   * The forearm.
   */
  lower: "leftLowerArm" | "rightLowerArm";

  /**
   * Its joints at clinical zero.
   */
  hung: IAutoMovieMotionHumanPosture["joints"];
}
