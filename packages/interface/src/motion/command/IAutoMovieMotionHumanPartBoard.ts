import type { IAutoMovieMotionHumanStep } from "../human/foot/IAutoMovieMotionHumanStep";

/**
 * Step onto the destination foot targets.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartBoard<
  Instant extends string = string,
> {
  /** Bind this operation on its reached action. */
  readonly type: "board";

  /** Live arguments on the shared action clock. */
  readonly props: Omit<IAutoMovieMotionHumanStep.IBoard<Instant>, "phases">;
}
