import type { IAutoMovieCapturePlanRequest } from "./IAutoMovieCapturePlanRequest";
import type { IAutoMovieCaptureSampling } from "./IAutoMovieCaptureSampling";

/**
 * Subject-local sampling and event windows. planCaptureFrames validates
 * positive fps/duration, a nonnegative window in whole frames or seconds, and in-range
 * explicit/event/cut seconds. Sampling is already admitted by
 * parseCapturePlanRequest; range rates and ordering are its responsibility.
 * Ordinary range samples stop before to, while explicit instants can include
 * the duration boundary.
 */
export interface IAutoMovieCaptureFramePlanProps {
  /** Running time of the subject in seconds. */
  durationSeconds: number;

  /** Frames per second of the subject's grid. */
  fps: number;

  /** The seconds drawn besides the windows. */
  sampling: IAutoMovieCaptureSampling;

  /** Seconds of the instants the caller named. */
  events: readonly number[];

  /** Seconds of the cuts detected in a file. */
  cuts: readonly number[];

  /** The time around an event or cut, or the frames on each side of it. */
  window: IAutoMovieCapturePlanRequest["window"];
}
