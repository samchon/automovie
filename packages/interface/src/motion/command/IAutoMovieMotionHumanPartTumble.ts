import type { IAutoMovieMotionHumanBase } from "../human/authoring/IAutoMovieMotionHumanBase";

/**
 * Turn the body over the ground about one of its axes.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartTumble<
  Instant extends string = string,
> {
  /** The operation that produces the part. */
  readonly type: "tumble";

  /** The axis, the turns, the shape and the instants on the clock. */
  readonly props: Omit<IAutoMovieMotionHumanBase.ITumble<Instant>, "phases">;
}
