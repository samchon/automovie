import type { IAutoMovieMotionHumanFlight } from "../human/templates/locomotion/IAutoMovieMotionHumanFlight";

/**
 * Leave a moving support at its own velocity, fly and land standing.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartFlightLeap<
  Instant extends string = string,
> {
  /** The human operation to prepare. */
  readonly type: "flightLeap";

  /** The composition supplies the phase clock when it places the operation. */
  readonly props: Omit<IAutoMovieMotionHumanFlight.ILeap<Instant>, "phases">;
}
