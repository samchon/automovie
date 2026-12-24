import type { IAutoMovieMotionHumanRepeat } from "../human/timing/IAutoMovieMotionHumanRepeat";

/**
 * A repeated stroke over the local phase window.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartOf<Instant extends string = string> {
  /** The operation that produces the part. */
  readonly type: "of";

  /** Arguments bound to the enclosing composition's clock. */
  readonly props: Omit<IAutoMovieMotionHumanRepeat.IOf<Instant>, "phases">;
}
