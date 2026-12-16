import type { AutoMovieMotionSampleSide } from "../schedule/AutoMovieMotionSampleSide";

/** A local instant reached by a film-time query. */
export interface IAutoMovieMotionClockSample {
  /** Local second, pinned to a source landmark when the film instant matches. */
  readonly time: number;

  /** Approach in source time, including an inward limit after rounding. */
  readonly side: AutoMovieMotionSampleSide;

  /** Local seconds per film second, zero on holds and undefined at a two-sided kink. */
  readonly rate: number | undefined;
}
