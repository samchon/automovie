import type { IAutoMovieMotionHumanBase } from "../human/authoring/IAutoMovieMotionHumanBase";

/** Turn the body over the ground about one of its axes. */
export interface IAutoMovieMotionHumanPartTumble<
  Instant extends string = string,
> {
  /** The operation that produces the part. */
  readonly type: "tumble";

  /** The axis, the turns, the shape and the instants on the clock. */
  readonly props: Omit<IAutoMovieMotionHumanBase.ITumble<Instant>, "phases">;
}
