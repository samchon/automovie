import type { AutoMovieMotionHumanTimingPause } from "./AutoMovieMotionHumanTimingPause";

/** A phase that lasts a named pause. */
export interface IAutoMovieMotionHumanTimingPause {
  /** Discriminator: a named pause. */
  type: "pause";

  /** The named pause. */
  pause: AutoMovieMotionHumanTimingPause;

  /** Absent from a named pause. */
  scale?: never;

  /** Absent from a named pause. */
  distance?: never;

  /** Absent from a named pause. */
  width?: never;

  /** Absent from a named pause. */
  seconds?: never;

  /** Absent from a named pause. */
  source?: never;
}
