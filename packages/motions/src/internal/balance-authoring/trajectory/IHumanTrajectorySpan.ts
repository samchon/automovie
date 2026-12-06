import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTrajectory,
} from "@automovie/interface";

export interface IHumanTrajectorySpan extends Omit<
  IAutoMovieMotionHumanTrajectory.IProps,
  "body" | "yaw" | "posture"
> {
  /** Bind the frame at a knot, then place the hips for each correction. */
  posture: (t: number) => (along: number) => IAutoMovieMotionHumanPosture;
}
