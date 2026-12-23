import type { IAutoMovieMotionHumanHand } from "../human/hand/IAutoMovieMotionHumanHand";

/**
 * Join or part the ends of a separating zipper.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartHandSeparatingZip<
  Instant extends string = string,
> {
  /** Operation requested by a reached input. */
  readonly type: "handSeparatingZip";

  /** Live arguments resolved on the enclosing action clock. */
  readonly props: Omit<IAutoMovieMotionHumanHand.ISeparatingZip<Instant>, "phases">;
}
