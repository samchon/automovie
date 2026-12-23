import type { IAutoMovieMotionHumanStep } from "../human/foot/IAutoMovieMotionHumanStep";

/**
 * Step over the named obstacle on the bound clock.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartStepOver<
  Instant extends string = string,
> {
  /** Operation requested by a reached input. */
  readonly type: "stepOver";

  /** Live arguments consumed only after the prerequisites succeed. */
  readonly props: Omit<IAutoMovieMotionHumanStep.IOver<Instant>, "phases">;
}
