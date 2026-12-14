import type { IAutoMovieJointPose } from "@automovie/interface";

/**
 * The root's and the mid joint's clinical angles.
 */
export interface IProximal {
  upper: IAutoMovieJointPose;
  lower: IAutoMovieJointPose;
}
