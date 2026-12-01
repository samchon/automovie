import { IAutoMovieTransform } from "@automovie/interface";
import type { IAutoMovieJointPose } from "@automovie/interface";

/** The pose of one region-masked keyframe. */
export interface IMaskMotionToRegionKeyframePose {
  root: IAutoMovieTransform | null;
  joints: IAutoMovieJointPose[];
  skeleton: string;
}
