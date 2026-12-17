import type { IAutoMovieMotionHumanBase } from "../human/authoring/IAutoMovieMotionHumanBase";

/** Bear the body on the admitted contact windows and posture keys. */
export interface IAutoMovieMotionHumanPartSupport<
  Instant extends string = string,
> {
  /** Bind the native support operation after timing succeeds. */
  readonly type: "support";

  /** Supply the clock from the enclosing action. */
  readonly props: Omit<IAutoMovieMotionHumanBase.ISupport<Instant>, "phases">;
}
