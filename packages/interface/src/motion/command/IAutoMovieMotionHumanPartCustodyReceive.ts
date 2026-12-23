import type { IAutoMovieMotionHumanCustody } from "../human/custody/IAutoMovieMotionHumanCustody";

/**
 * Receive an offered prop at the shared contact instant.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartCustodyReceive<
  Instant extends string = string,
> {
  /** Bind this operation after the preceding commands have run. */
  readonly type: "custodyReceive";

  /** Live arguments resolved on the enclosing action clock. */
  readonly props: Omit<IAutoMovieMotionHumanCustody.IReceive<Instant>, "phases">;
}
