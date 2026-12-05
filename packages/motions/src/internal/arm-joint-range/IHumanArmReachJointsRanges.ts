import type { IAutoMovieJointConstraint } from "@automovie/interface";

/**
 * The ranges F reads, in the fit's frame (the right arm's).
 */
export interface IHumanArmReachJointsRanges {
  /**
   * The shoulder's.
   */
  upper: IAutoMovieJointConstraint | null;

  /**
   * The forearm's, whose twist the wrist's distal twist is read against.
   */
  lower: IAutoMovieJointConstraint | null;

  /**
   * The hand's.
   */
  hand: IAutoMovieJointConstraint | null;
}
