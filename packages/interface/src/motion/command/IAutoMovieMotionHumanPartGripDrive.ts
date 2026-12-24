import type { IAutoMovieMotionHumanGrip } from "../human/hand/IAutoMovieMotionHumanGrip";

/**
 * Maintain the grip while driving an articulation.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartGripDrive<
  Instant extends string = string,
> {
  /** Operation requested by a reached input. */
  readonly type: "gripDrive";

  /** Live arguments resolved on the enclosing action clock. */
  readonly props: Omit<IAutoMovieMotionHumanGrip.IDrive<Instant>, "phases">;
}
