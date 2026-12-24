import type { IAutoMovieMotionHumanStep } from "../human/foot/IAutoMovieMotionHumanStep";

/**
 * Climb a stair flight on the specified step clock.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartStepClimb<
  Instant extends string = string,
> {
  /** Bind this operation on its reached action. */
  readonly type: "stepClimb";

  /** Live arguments on the shared action clock. */
  readonly props: Omit<IAutoMovieMotionHumanStep.IClimb<Instant>, "phases">;
}
