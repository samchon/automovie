import type { IAutoMovieMotionHumanHand } from "../human/hand/IAutoMovieMotionHumanHand";

/**
 * Type text on a US QWERTY keyboard.
 *
 * The compiler resolves the text to key sites, assigns the permitted hands
 * and schedules contacts. Refuse unsupported characters at their position in
 * the input. A pause follows the key at its one-based index.
 *
 * @template Instant The instants of the enclosing action.
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartTyping<
  Instant extends string = string,
> {
  /** Selects keyboard text entry. */
  readonly type: "typing";

  /** Text, keyboard, starting instant and optional hand and pause constraints. */
  readonly props: Omit<IAutoMovieMotionHumanHand.IType<Instant>, "phases">;
}
