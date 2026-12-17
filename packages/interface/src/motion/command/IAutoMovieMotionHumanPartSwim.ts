import type { IAutoMovieMotionHumanBase } from "../human/authoring/IAutoMovieMotionHumanBase";

/** Fit a measured stroke on the enclosing action clock. */
export interface IAutoMovieMotionHumanPartSwim<
  Instant extends string = string,
> {
  /** Native operation selected by the declaration. */
  readonly type: "swim";

  /** Live inputs read when this operation is reached. */
  readonly props: Omit<IAutoMovieMotionHumanBase.ISwim<Instant>, "phases">;
}
