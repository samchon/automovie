import type { IAutoMovieMotionFrameTargetWorld, IAutoMovieQuaternion } from "@automovie/interface";

export interface IFootPatternFrame {
  target: IAutoMovieMotionFrameTargetWorld;
  relativeRotation: IAutoMovieQuaternion;
}
