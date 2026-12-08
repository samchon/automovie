import type { IAutoMovieMotionHumanGrasp } from "@automovie/interface";

/**
 * The clasp both partners take.
 */
export interface IChoice {
  /**
   * This person's grip: its turn, its wrist goal, its shown hand and its arm.
   */
  mine: IAutoMovieMotionHumanGrasp.IReach;

  /**
   * The partner's grip, as the partner will take it.
   */
  theirs: IAutoMovieMotionHumanGrasp.IReach;

  /**
   * The least gap of either open hand's phalanges to the other's forearm,
   * metres.
   */
  clearance: number;
}
