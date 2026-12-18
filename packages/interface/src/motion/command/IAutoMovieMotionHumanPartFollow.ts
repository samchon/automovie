import type { IAutoMovieMotionHumanSecondary } from "../human/templates/interaction/IAutoMovieMotionHumanSecondary";

/** Let a limp chain of bones swing after its driver in the parts beneath. */
export interface IAutoMovieMotionHumanPartFollow<
  Instant extends string = string,
> {
  /** The operation that produces the part. */
  readonly type: "follow";

  /** The chain, its driver, its response and the window. */
  readonly props: Omit<IAutoMovieMotionHumanSecondary.IFollow<Instant>, "phases">;
}
