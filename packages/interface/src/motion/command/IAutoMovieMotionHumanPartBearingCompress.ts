import type { IAutoMovieMotionHumanBearing } from "../human/templates/interaction/IAutoMovieMotionHumanBearing";

/**
 * Bind a compression response to the supported body.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartBearingCompress<
  Instant extends string = string,
> {
  /** Native operation selected by the declaration. */
  readonly type: "bearingCompress";

  /** Live inputs read when this operation is reached. */
  readonly props: Omit<IAutoMovieMotionHumanBearing.ICompress<Instant>, "phases">;
}
