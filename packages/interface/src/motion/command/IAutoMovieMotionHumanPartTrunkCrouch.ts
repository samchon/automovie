import type { IAutoMovieMotionHumanTrunk } from "../human/body/IAutoMovieMotionHumanTrunk";

/**
 * Lower the body into a crouched stance on the action clock.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartTrunkCrouch<
  Instant extends string = string,
> {
  /** Operation requested by a reached input. */
  readonly type: "trunkCrouch";

  /** Live arguments resolved on the enclosing action clock. */
  readonly props: Omit<IAutoMovieMotionHumanTrunk.ICrouch<Instant>, "phases">;
}
