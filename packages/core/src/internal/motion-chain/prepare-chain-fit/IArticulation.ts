import type { IAutoMovieJointPose } from "@automovie/interface";

/**
 * The chain's two joint records of one pose.
 */
export interface IArticulation {
  /**
   * The pose's last record of the root joint, or null angles.
   */
  upper: IAutoMovieJointPose;

  /**
   * The pose's last record of the mid joint, or null angles.
   */
  lower: IAutoMovieJointPose;
}
