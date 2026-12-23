import type { IAutoMovieMotionHumanBase } from "../human/authoring/IAutoMovieMotionHumanBase";

/**
 * Lower from standing so a palm reaches a low goal, then return upright.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartLower<
  Instant extends string = string,
> {
  /** Bind the lower operation after timing succeeds. */
  readonly type: "lower";

  /** The instants, low goal, hand, strategy and thigh brace without the clock. */
  readonly props: Omit<IAutoMovieMotionHumanBase.ILower<Instant>, "phases">;
}
