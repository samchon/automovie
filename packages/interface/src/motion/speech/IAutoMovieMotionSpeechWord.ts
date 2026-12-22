import type { IAutoMovieMotionSpeechStress } from "./IAutoMovieMotionSpeechStress";

/** A word of a spoken line. */
export interface IAutoMovieMotionSpeechWord {
  /** The word as written, for its findings. */
  readonly text: string;

  /** The frame it begins, on the line's clock; may be fractional. */
  readonly startFrame: number;

  /** The frame it ends, after `startFrame`; may be fractional. */
  readonly endFrame: number;

  /** Absent: the word carries no accent. */
  readonly stress?: IAutoMovieMotionSpeechStress;
}
