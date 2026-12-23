import type { IAutoMovieMotionHumanBase } from "../human/authoring/IAutoMovieMotionHumanBase";

/**
 * Fit the rider to a moving deck or a runner trajectory.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartGlide<
  Instant extends string = string,
> {
  /** Bind the path only when the glide is reached. */
  readonly type: "glide";

  /** Surface, strokes and stance on the enclosing clock. */
  readonly props: Omit<IAutoMovieMotionHumanBase.IGlide<Instant>, "phases">;
}
