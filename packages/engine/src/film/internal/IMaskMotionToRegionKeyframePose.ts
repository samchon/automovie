import { IAutoMovieTransform } from "@automovie/interface";
import type { IAutoMovieJointPose } from "@automovie/interface";

export interface IMaskMotionToRegionKeyframePose {
  root: IAutoMovieTransform | null;
  joints: IAutoMovieJointPose[];
  skeleton: string;
}
