import type { IAutoMovieMotionHumanBearing } from "../human/templates/interaction/IAutoMovieMotionHumanBearing";

/** Bear on the selected target over the fitted support. */
export interface IAutoMovieMotionHumanPartBearingBear<
  Instant extends string = string,
> {
  /** Operation requested by a reached input. */
  readonly type: "bearingBear";

  /** Live arguments consumed only after the prerequisites succeed. */
  readonly props: Omit<IAutoMovieMotionHumanBearing.IBear<Instant>, "phases">;
}
