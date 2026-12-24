import type { IAutoMovieMotionHumanBase } from "../human/authoring/IAutoMovieMotionHumanBase";

/**
 * Swing from stationary grips on a declared time interval.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartSwing<
  Instant extends string = string,
> {
  /** Bind this operation after its prerequisites have run. */
  readonly type: "swing";

  /** Live arguments on the enclosing action clock. */
  readonly props: Omit<IAutoMovieMotionHumanBase.ISwing<Instant>, "phases">;
}
