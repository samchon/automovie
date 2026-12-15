import type { IAutoMovieMotionHumanHandVoicedNote } from "./IAutoMovieMotionHumanHandVoicedNote";

/**
 * A voiced passage (`AutoMovieMotionHumanHand.measureVoice`).
 */
export interface IAutoMovieMotionHumanHandVoiced {
  /** Each note's digit and place, in the notes' order. */
  notes: readonly IAutoMovieMotionHumanHandVoicedNote[];

  /** Seconds from the first onset to the last release. */
  duration: number;

  /** The last release or key return, in seconds from the score's origin. */
  end: number;
}
