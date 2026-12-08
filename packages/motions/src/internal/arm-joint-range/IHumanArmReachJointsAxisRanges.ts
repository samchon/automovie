import type { IAutoMovieJointConstraint } from "@automovie/interface";

/**
 * Each axis's range a chart is read against; null for an immobile axis.
 */
export interface IHumanArmReachJointsAxisRanges {
  /**
   * The flexion's.
   */
  flexion: IAutoMovieJointConstraint["flexion"] | undefined;

  /**
   * The abduction's.
   */
  abduction: IAutoMovieJointConstraint["flexion"] | undefined;

  /**
   * The twist's.
   */
  twist: IAutoMovieJointConstraint["flexion"] | undefined;
}
