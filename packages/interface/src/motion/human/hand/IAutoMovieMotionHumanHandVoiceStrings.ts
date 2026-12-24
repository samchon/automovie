/**
 * An instrument whose open strings are plucked: a harp or a zither.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export interface IAutoMovieMotionHumanHandVoiceStrings {
  /** The variant's tag. */
  type: "strings";

  /** Site prefix followed by the open string's MIDI note number. */
  prefix: string;

  /** The instrument's subject. */
  prop: string;
}
