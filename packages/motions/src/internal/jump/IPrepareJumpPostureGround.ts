import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/**
 * The ground writers and exact same-instant fit producers for the same jump.
 */
export interface IPrepareJumpPostureGround {
  /**
   * The push's posture at the action's time.
   */
  pushing(t: number): IAutoMovieMotionHumanPosture;

  /**
   * The landing's posture at the action's time.
   */
  landed(t: number): IAutoMovieMotionHumanPosture;
}
