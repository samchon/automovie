import type { IAutoMovieMotionHumanBase } from "../human/authoring/IAutoMovieMotionHumanBase";

/** Prepare a standing base with its sway and carrier. */
export interface IAutoMovieMotionHumanPartStand<
  Instant extends string = string,
> {
  /** Bind this operation on its reached action. */
  readonly type: "stand";

  /** Live arguments on the shared action clock. */
  readonly props: Omit<IAutoMovieMotionHumanBase.IStand<Instant>, "phases">;
}
