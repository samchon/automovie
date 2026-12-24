import type { IAutoMovieMotionHumanGrip } from "../human/hand/IAutoMovieMotionHumanGrip";

/**
 * Rest the back of an open hand on a body site.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartHandBack<
  Instant extends string = string,
> {
  /** Operation requested by a reached input. */
  readonly type: "handBack";

  /** Live arguments resolved on the enclosing action clock. */
  readonly props: Omit<IAutoMovieMotionHumanGrip.IHandBack<Instant>, "phases">;
}
