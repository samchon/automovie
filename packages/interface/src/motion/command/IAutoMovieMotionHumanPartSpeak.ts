import type { IAutoMovieMotionSpeechLine } from "../speech/IAutoMovieMotionSpeechLine";

/**
 * Speak a line as part of an action, from one of its instants.
 *
 * It is the line of `IAutoMovieMotionPerformance.speech` on the action's own
 * clock, with the same instants for other actions to start on. An action cut
 * before its line ends stops the voice there.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartSpeak<
  Instant extends string = string,
> {
  /** Operation requested on the enclosing action clock. */
  readonly type: "speak";

  /** Live arguments resolved on the enclosing action clock. */
  readonly props: {
    /** The instant the line begins. */
    readonly start: Instant;

    /** The line. */
    readonly speech: IAutoMovieMotionSpeechLine;
  };
}
