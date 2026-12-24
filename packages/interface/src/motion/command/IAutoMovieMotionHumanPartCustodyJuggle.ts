import type { IAutoMovieMotionHumanCustody } from "../human/custody/IAutoMovieMotionHumanCustody";

/**
 * Alternate throws and catches on an admitted juggling pattern.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartCustodyJuggle<
  Instant extends string = string,
> {
  /** Operation requested by a reached input. */
  readonly type: "custodyJuggle";

  /** Live arguments resolved on the enclosing action clock. */
  readonly props: Omit<IAutoMovieMotionHumanCustody.IJuggle<Instant>, "phases">;
}
