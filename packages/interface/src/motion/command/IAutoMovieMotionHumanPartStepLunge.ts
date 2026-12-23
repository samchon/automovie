import type { IAutoMovieMotionHumanStep } from "../human/foot/IAutoMovieMotionHumanStep";

/**
 * Step into a lunge on the declared contact clock.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartStepLunge<
  Instant extends string = string,
> {
  /** Native operation selected by the declaration. */
  readonly type: "stepLunge";

  /** Live inputs read when this operation is reached. */
  readonly props: Omit<IAutoMovieMotionHumanStep.ILunge<Instant>, "phases">;
}
