import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
} from "@automovie/interface";

/** A frame a supported part bears on. */
export type SupportTarget =
  | IAutoMovieMotionFrameTarget
  | IAutoMovieMotionFrameTargetProportional;
