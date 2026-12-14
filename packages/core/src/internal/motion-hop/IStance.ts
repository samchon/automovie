import type { IAutoMovieMotionInterval } from "@automovie/interface";

/** Private stance and its following flight apex. */
export interface IStance extends IAutoMovieMotionInterval {
  apexTime: number;
}
