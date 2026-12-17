import type { IAutoMovieMotionHumanBase } from "../human/authoring/IAutoMovieMotionHumanBase";

/** Settle onto a support surface through the named instants. */
export interface IAutoMovieMotionHumanPartLieOn<
  Instant extends string = string,
> {
  /** Bind this operation on its reached action. */
  readonly type: "lieOn";

  /** Live arguments on the shared action clock. */
  readonly props: Omit<IAutoMovieMotionHumanBase.ILieOn<Instant>, "phases">;
}
