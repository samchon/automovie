import type { IAutoMovieMotionHumanBase } from "../human/authoring/IAutoMovieMotionHumanBase";

/**
 * Rise from the entered seat to a standing support.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartStandUp<
  Instant extends string = string,
> {
  /** Bind the operation only after its prerequisites succeed. */
  readonly type: "standUp";

  /** Live arguments resolved on the enclosing action clock. */
  readonly props: Omit<IAutoMovieMotionHumanBase.IStandUp<Instant>, "phases">;
}
