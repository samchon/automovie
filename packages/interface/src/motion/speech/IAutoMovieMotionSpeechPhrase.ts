/**
 * A stretch of a line spoken without a break. The time from one phrase's end to
 * the next one's start is a pause.
 */
export interface IAutoMovieMotionSpeechPhrase {
  /** The frame it begins, on the line's clock; may be fractional. */
  readonly startFrame: number;

  /** The frame it ends, after `startFrame`; may be fractional. */
  readonly endFrame: number;

  /**
   * How the pitch leaves it: `falling` as a statement closes, `rising` as a
   * question does, `level` as an unfinished thought.
   */
  readonly ending: "falling" | "rising" | "level";
}
