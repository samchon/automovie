import type { IAutoMovieMotionHumanBase } from "../human/authoring/IAutoMovieMotionHumanBase";

/** Move a seated performer between supported positions. */
export interface IAutoMovieMotionHumanPartScoot<
  Instant extends string = string,
> {
  /** Native operation selected by the declaration. */
  readonly type: "scoot";

  /** Live inputs read when this operation is reached. */
  readonly props: Omit<IAutoMovieMotionHumanBase.IScoot<Instant>, "phases">;
}
