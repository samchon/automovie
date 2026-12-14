import type { IAutoMovieJointPose } from "@automovie/interface";

/*
 * Whether one coordinate is left as it was asked.
 */
export interface IKept {
  (shown: IAutoMovieJointPose, raw: IAutoMovieJointPose): boolean;
}
