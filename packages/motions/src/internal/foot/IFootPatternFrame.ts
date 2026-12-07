import type {
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieQuaternion,
} from "@automovie/interface";

/**
 * A foot pattern's world target and its rotation relative to that target.
 */
export interface IFootPatternFrame {
  target: IAutoMovieMotionFrameTargetWorld;
  relativeRotation: IAutoMovieQuaternion;
}
