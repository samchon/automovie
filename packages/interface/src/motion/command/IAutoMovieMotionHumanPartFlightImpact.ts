import type { IAutoMovieMotionHumanFlight } from "../human/templates/locomotion/IAutoMovieMotionHumanFlight";

/**
 * Launch and absorb a feet-first landing.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartFlightImpact<
  Instant extends string = string,
> {
  /** The human operation to prepare. */
  readonly type: "flightImpact";

  /** The composition supplies the phase clock when it places the operation. */
  readonly props: Omit<IAutoMovieMotionHumanFlight.IImpact<Instant>, "phases">;
}
