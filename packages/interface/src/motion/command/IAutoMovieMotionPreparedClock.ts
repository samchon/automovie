import type { AutoMovieMotionSampleSide } from "../schedule/AutoMovieMotionSampleSide";
import type { IAutoMovieMotionClockSample } from "./IAutoMovieMotionClockSample";

/** One ordered placement with the original local instants retained. */
export interface IAutoMovieMotionPreparedClock {
  /** Film seconds in the order of the source cuts. */
  readonly projected: readonly number[];

  /** Read local seconds, holding both endpoints even at infinite film times. */
  time(film: number): number;

  /** Bind a direction for readers that also consume the side or derivative. */
  read(
    side: AutoMovieMotionSampleSide,
  ): (
    film: number,
  ) => IAutoMovieMotionClockSample;
}
