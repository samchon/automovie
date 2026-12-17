import type { IAutoMovieMotionHumanBase } from "../human/authoring/IAutoMovieMotionHumanBase";

/** Follow the declared footfalls on their contact windows. */
export interface IAutoMovieMotionHumanPartFootwork<
  Instant extends string = string,
> {
  /** Bind this operation on its reached action. */
  readonly type: "footwork";

  /** Live arguments on the shared action clock. */
  readonly props: Omit<IAutoMovieMotionHumanBase.IFootwork<Instant>, "phases">;
}
