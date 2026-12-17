import type { IAutoMovieMotionHumanBase } from "../human/authoring/IAutoMovieMotionHumanBase";

/** Swing from stationary grips on a declared time interval. */
export interface IAutoMovieMotionHumanPartSwing<
  Instant extends string = string,
> {
  /** Bind this operation after its prerequisites have run. */
  readonly type: "swing";

  /** Live arguments on the enclosing action clock. */
  readonly props: Omit<IAutoMovieMotionHumanBase.ISwing<Instant>, "phases">;
}
