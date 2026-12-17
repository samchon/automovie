import type { IAutoMovieMotionHumanBase } from "../human/authoring/IAutoMovieMotionHumanBase";

/** Rise from the entered seat to a standing support. */
export interface IAutoMovieMotionHumanPartStandUp<
  Instant extends string = string,
> {
  /** Bind the operation only after its prerequisites succeed. */
  readonly type: "standUp";

  /** Live arguments resolved on the enclosing action clock. */
  readonly props: Omit<IAutoMovieMotionHumanBase.IStandUp<Instant>, "phases">;
}
