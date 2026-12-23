import type { IAutoMovieMotionHumanHand } from "../human/hand/IAutoMovieMotionHumanHand";

/**
 * Close or release a fastener with the selected hand.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartHandFasten<
  Instant extends string = string,
> {
  /** Operation requested by a reached input. */
  readonly type: "handFasten";

  /** Live arguments resolved on the enclosing action clock. */
  readonly props: Omit<IAutoMovieMotionHumanHand.IFasten<Instant>, "phases">;
}
