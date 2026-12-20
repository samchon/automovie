import type { IAutoMovieJointPose, IAutoMoviePose } from "@automovie/interface";

/** A pose with its last record of each bone, by the bone's index. */
export interface IPoseJointIndex {
  pose: IAutoMoviePose;
  joints: readonly IAutoMovieJointPose[];
  byBone: readonly (IAutoMovieJointPose | undefined)[];
}
