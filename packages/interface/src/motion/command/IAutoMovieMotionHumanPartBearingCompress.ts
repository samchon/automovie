import type { IAutoMovieMotionHumanBearing } from "../human/templates/interaction/IAutoMovieMotionHumanBearing";

/** Bind a compression response to the supported body. */
export interface IAutoMovieMotionHumanPartBearingCompress<
  Instant extends string = string,
> {
  /** Native operation selected by the declaration. */
  readonly type: "bearingCompress";

  /** Live inputs read when this operation is reached. */
  readonly props: Omit<IAutoMovieMotionHumanBearing.ICompress<Instant>, "phases">;
}
