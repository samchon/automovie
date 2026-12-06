import type { IAutoMovieMotionProfile } from "@automovie/interface";

/** One planned track and the profile it plans. */
export interface IPlanned {
  start: number;
  plan: IAutoMovieMotionProfile.IPlan;
  profile: IAutoMovieMotionProfile;

  /** A pendulum's period, seconds. */
  period: number | undefined;
}
