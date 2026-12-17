import type { IAutoMovieMotionHumanBase } from "../human/authoring/IAutoMovieMotionHumanBase";

/** Roll the body on the supporting surface. */
export interface IAutoMovieMotionHumanPartRoll<
  Instant extends string = string,
> {
  /** Operation requested by a reached input. */
  readonly type: "roll";

  /** Live arguments consumed only after the prerequisites succeed. */
  readonly props: Omit<IAutoMovieMotionHumanBase.IRoll<Instant>, "phases">;
}
