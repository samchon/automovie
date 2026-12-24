import type { IAutoMovieMotionInterval } from "@automovie/interface";

/** One touch of the recording without a gap. */
export interface IClipSpan {
  /** Number of the map's entry. */
  readonly contact: number;

  /** Its seconds. */
  readonly during: IAutoMovieMotionInterval;
}
