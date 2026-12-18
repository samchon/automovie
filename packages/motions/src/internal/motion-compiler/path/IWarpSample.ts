import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

/** The body beneath a warp at one second. */
export interface IWarpSample {
  /** The posture the parts beneath display. */
  posture: IAutoMovieMotionHumanPosture;

  /** The same posture as joint angles. */
  pose: IAutoMoviePose;

  /** The world frames of the limb's bones and of the bone it hangs from. */
  bones: IAutoMovieResolvedBones;

  /** The effector's point in the world, metres. */
  point: IAutoMovieVector3;

  /** The input's frame that holds the limb beneath; the world when absent. */
  frame: IAutoMovieMotionFrameSample | undefined;
}
