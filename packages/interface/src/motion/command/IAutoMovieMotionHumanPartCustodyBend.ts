import type { IAutoMovieMotionHumanCustody } from "../human/custody/IAutoMovieMotionHumanCustody";

/**
 * Bend a held, hinged pole between a planted tip and the top hand's grip.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartCustodyBend<
  Instant extends string = string,
> {
  /** Bind the operation only after its prerequisites succeed. */
  readonly type: "custodyBend";

  /** Live arguments resolved on the enclosing action clock. */
  readonly props: Omit<IAutoMovieMotionHumanCustody.IBend<Instant>, "phases">;
}
