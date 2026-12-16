import type { IAutoMovieMotionOccurrence } from "./IAutoMovieMotionOccurrence";
import type { IAutoMovieMotionPreparedClock } from "./IAutoMovieMotionPreparedClock";

/** A placed clock requested by a consumer. */
export interface IAutoMovieMotionClockOutput {
  /** The published result category. */
  readonly type: "clock";

  /** Address of this clock instance. */
  readonly occurrence: IAutoMovieMotionOccurrence;

  /** Prepared source reader and ordered film instants. */
  readonly value: IAutoMovieMotionPreparedClock;
}
