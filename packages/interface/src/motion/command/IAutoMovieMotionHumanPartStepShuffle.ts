import type { IAutoMovieMotionHumanStep } from "../human/foot/IAutoMovieMotionHumanStep";

/**
 * Shift the feet over the declared shuffle interval.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartStepShuffle<
  Instant extends string = string,
> {
  /** Native operation selected by the declaration. */
  readonly type: "stepShuffle";

  /** Live inputs read when this operation is reached. */
  readonly props: Omit<IAutoMovieMotionHumanStep.IShuffle<Instant>, "phases">;
}
