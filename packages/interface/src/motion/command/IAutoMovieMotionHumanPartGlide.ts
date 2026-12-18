import type { IAutoMovieMotionHumanBase } from "../human/authoring/IAutoMovieMotionHumanBase";

/** Fit the rider to a moving deck or a runner trajectory. */
export interface IAutoMovieMotionHumanPartGlide<
  Instant extends string = string,
> {
  /** Bind the path only when the glide is reached. */
  readonly type: "glide";

  /** Surface, strokes and stance on the enclosing clock. */
  readonly props: Omit<IAutoMovieMotionHumanBase.IGlide<Instant>, "phases">;
}
