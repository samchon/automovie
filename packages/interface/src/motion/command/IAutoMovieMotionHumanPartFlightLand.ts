import type { IAutoMovieMotionHumanFlight } from "../human/templates/locomotion/IAutoMovieMotionHumanFlight";

/**
 * Absorb an arrival on a support, a soft surface or in water.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartFlightLand<
  Instant extends string = string,
> {
  /** The operation that produces the part. */
  readonly type: "flightLand";

  /** What bears the body, how it gives and the instants on the clock. */
  readonly props: IAutoMovieMotionHumanFlight.ILand<Instant>;
}
