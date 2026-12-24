import type { IAutoMovieMotionInterval } from "../../motion/schedule/IAutoMovieMotionInterval";

/** A span in which a measure has no value. */
export interface IAutoMovieMeasuredUnknown {
  /** The variant. */
  readonly type: "unknown";

  /** Seconds. */
  readonly interval: IAutoMovieMotionInterval;

  /** What is missing: a field of a rig, a body that is absent, or a service. */
  readonly missing: string;
}
