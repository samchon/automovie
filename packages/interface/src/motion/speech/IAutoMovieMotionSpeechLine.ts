import type { IAutoMovieDialogueMouthRange } from "../../production/timeline/IAutoMovieDialogueMouthRange";
import type { IAutoMovieMotionSpeechPhrase } from "./IAutoMovieMotionSpeechPhrase";
import type { IAutoMovieMotionSpeechWord } from "./IAutoMovieMotionSpeechWord";

/**
 * A spoken line as its mouth shapes, words and phrases in time.
 *
 * All its frames count on one clock, `fps` to the second: the clock of the
 * dialogue timeline its visemes came from. Only distances on that clock matter.
 * The line begins with the first viseme range, wherever the clock puts it, and
 * whoever speaks it says when that is.
 *
 * @todo Waits for the engine to drive the scalar channels that a model
 *   declares. Then those channels, and a table from sound to their weights,
 *   replace this type.
 */
export interface IAutoMovieMotionSpeechLine {
  /** The dialogue line's id, unique among the performer's lines. */
  readonly line: string;

  /**
   * Frames per second of every frame of the line.
   *
   * @exclusiveMinimum 0
   */
  readonly fps: number;

  /**
   * The timed visemes, in order and without overlap, `sil` filling the pauses:
   * `IAutoMovieDialogueVisemeTimeline.ranges`.
   *
   * @minItems 1
   */
  readonly ranges: readonly IAutoMovieDialogueMouthRange[];

  /** The words in order; an empty list gives the line no word or stress. */
  readonly words: readonly IAutoMovieMotionSpeechWord[];

  /** The phrases in order; an empty list gives the line no phrase or pause. */
  readonly phrases: readonly IAutoMovieMotionSpeechPhrase[];

  /**
   * How far each viseme goes from the resting mouth to its full shape: low for
   * a mumble. Lips that must close still close. Absent: 1, the full shape.
   *
   * @exclusiveMinimum 0
   * @maximum 1
   */
  readonly articulation?: number;

  /**
   * The level of the voice in decibels above conversation; negative for a
   * quieter one. The jaw opens further for a louder voice. Absent: 0,
   * conversation.
   */
  readonly volume?: number;
}
