import type { IAutoMovieMotionHumanRepeat } from "../human/timing/IAutoMovieMotionHumanRepeat";

/** A repeated stroke over the local phase window. */
export interface IAutoMovieMotionHumanPartOf<Instant extends string = string> {
  /** The operation that produces the part. */
  readonly type: "of";

  /** Arguments bound to the enclosing composition's clock. */
  readonly props: Omit<IAutoMovieMotionHumanRepeat.IOf<Instant>, "phases">;
}
