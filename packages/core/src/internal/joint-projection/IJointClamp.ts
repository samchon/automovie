import type { IAutoMovieJointPose } from "@automovie/interface";

/**
 * A joint's range-of-motion clamp: the nearest admitted pose of one bone.
 */
export interface IJointClamp {
  (joint: IAutoMovieJointPose): IAutoMovieJointPose;
}
