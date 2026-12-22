/** An instant within a spoken line. */
export interface IAutoMovieMotionSpeechCue {
  /** The variant's tag. */
  readonly type: "speech";

  /** The performer who speaks the line. */
  readonly performer: string;

  /** The line. */
  readonly line: string;

  /**
   * What the instant is.
   *
   * - `start` and `end`: the line begins and has ended.
   * - `word`: a word begins.
   * - `stress`: an accent peaks.
   * - `phraseStart` and `phraseEnd`: a phrase begins and ends.
   * - `pause`: the middle of a pause between two phrases.
   */
  readonly anchor:
    | "start"
    | "end"
    | "word"
    | "stress"
    | "phraseStart"
    | "phraseEnd"
    | "pause";

  /**
   * Which occurrence of the anchor in the line, from 0; `start` and `end` have
   * one. Absent: the first. An occurrence the line lacks is refused.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly index?: number;

  /** Signed film seconds after the selected occurrence. Absent: at it. */
  readonly offset?: number;
}
