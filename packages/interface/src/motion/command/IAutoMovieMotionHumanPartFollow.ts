import type { IAutoMovieMotionHumanSecondary } from "../human/templates/interaction/IAutoMovieMotionHumanSecondary";

/**
 * Let a limp chain of bones swing after its driver in the parts beneath.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartFollow<
  Instant extends string = string,
> {
  /** The operation that produces the part. */
  readonly type: "follow";

  /** The chain, its driver, its response and the window. */
  readonly props: Omit<IAutoMovieMotionHumanSecondary.IFollow<Instant>, "phases">;
}
