import type { IAutoMovieMotionFrameSample } from "@automovie/interface";

/** One placed phase on the plan clock. */
export interface ISegment {
  start: number;
  at: (t: number) => IAutoMovieMotionFrameSample;
}
