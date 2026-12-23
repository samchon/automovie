import type { IAutoMovieMotionHumanFoot } from "../human/foot/IAutoMovieMotionHumanFoot";

/**
 * Plant one foot on a bound support.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartFootPlant<
  Instant extends string = string,
> {
  /** Operation requested by a reached input. */
  readonly type: "footPlant";

  /** Live arguments resolved on the enclosing action clock. */
  readonly props: Omit<IAutoMovieMotionHumanFoot.IPlant<Instant>, "phases">;
}
