import type { IAutoMovieMotionHumanBase } from "../human/authoring/IAutoMovieMotionHumanBase";

/** Carry the body along a flight route with an optional landing. */
export interface IAutoMovieMotionHumanPartFly<Instant extends string = string> {
  /** Bind the operation only after its prerequisites succeed. */
  readonly type: "fly";

  /** Live arguments resolved on the enclosing action clock. */
  readonly props: Omit<IAutoMovieMotionHumanBase.IFly<Instant>, "phases">;
}
