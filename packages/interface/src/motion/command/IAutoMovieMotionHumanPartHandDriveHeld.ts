import type { IAutoMovieMotionHumanHand } from "../human/hand/IAutoMovieMotionHumanHand";

/**
 * Drive an articulation of the object already held.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartHandDriveHeld<
  Instant extends string = string,
> {
  /** Bind the native operation when this instruction is reached. */
  readonly type: "handDriveHeld";

  /** Live arguments resolved on the enclosing action clock. */
  readonly props: Omit<IAutoMovieMotionHumanHand.IDriveHeld<Instant>, "phases">;
}
