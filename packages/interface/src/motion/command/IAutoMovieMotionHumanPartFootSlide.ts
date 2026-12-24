import type { IAutoMovieMotionHumanFoot } from "../human/foot/IAutoMovieMotionHumanFoot";

/**
 * Slide a foot contact along the declared displacement.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartFootSlide<
  Instant extends string = string,
> {
  /** Operation requested by a reached input. */
  readonly type: "footSlide";

  /** Live arguments resolved on the enclosing action clock. */
  readonly props: Omit<IAutoMovieMotionHumanFoot.ISlide<Instant>, "phases">;
}
