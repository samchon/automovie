import type { IAutoMovieMotionHumanBase } from "../human/authoring/IAutoMovieMotionHumanBase";

/** Prepare a supported descent to a lying posture. */
export interface IAutoMovieMotionHumanPartLieDown<
  Instant extends string = string,
> {
  /** Bind the native operation when this instruction is reached. */
  readonly type: "lieDown";

  /** Live arguments resolved on the enclosing action clock. */
  readonly props: Omit<IAutoMovieMotionHumanBase.ILieDown<Instant>, "phases">;
}
