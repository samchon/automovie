import type { IAutoMovieSpeedProfile } from "@automovie/interface";

/** The averaged state, with its jerk: the acceleration's step over the window. */
export interface IMotionTrajectoryJerkState extends IAutoMovieSpeedProfile.IState {
  jerk: number;
}
