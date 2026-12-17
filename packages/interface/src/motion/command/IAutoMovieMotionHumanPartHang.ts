import type { IAutoMovieMotionHumanBase } from "../human/authoring/IAutoMovieMotionHumanBase";

/** Transfer body support between ordered sets of holds. */
export interface IAutoMovieMotionHumanPartHang<
  Instant extends string = string,
> {
  /** Bind the native operation on the reached action. */
  readonly type: "hang";

  /** Live arguments resolved on the enclosing action clock. */
  readonly props: Omit<IAutoMovieMotionHumanBase.IHang<Instant>, "phases">;
}
