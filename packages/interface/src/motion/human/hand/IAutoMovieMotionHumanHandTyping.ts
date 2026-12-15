import type { IAutoMovieMotionHumanHand } from "./IAutoMovieMotionHumanHand";

/**
 * Text typed on a QWERTY computer keyboard by touch typing, both hands on the
 * home row.
 *
 * @template Instant The phases' instant names a keystroke is struck at.
 */
export interface IAutoMovieMotionHumanHandTyping<
  Instant extends string = string,
> {
  /** The variant's tag. */
  type: "typing";
  /** The keystrokes in time order. */
  keystrokes: readonly IAutoMovieMotionHumanHand.IKeystroke<Instant>[];
}
