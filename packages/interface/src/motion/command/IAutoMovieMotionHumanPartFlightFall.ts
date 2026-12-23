import type { IAutoMovieMotionHumanFlight } from "../human/templates/locomotion/IAutoMovieMotionHumanFlight";

/**
 * Fall, slowed by air, a canopy or a line.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartFlightFall<
  Instant extends string = string,
> {
  /** The operation that produces the part. */
  readonly type: "flightFall";

  /** The drag, the canopy or line, the landing and the instants on the clock. */
  readonly props: IAutoMovieMotionHumanFlight.IFall<Instant>;
}
