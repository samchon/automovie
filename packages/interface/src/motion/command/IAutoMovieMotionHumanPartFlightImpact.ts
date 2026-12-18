import type { IAutoMovieMotionHumanFlight } from "../human/templates/locomotion/IAutoMovieMotionHumanFlight";

/** Launch and absorb a feet-first landing. */
export interface IAutoMovieMotionHumanPartFlightImpact<Instant extends string = string> {
  /** The human operation to prepare. */
  readonly type: "flightImpact";

  /** The composition supplies the phase clock when it places the operation. */
  readonly props: Omit<IAutoMovieMotionHumanFlight.IImpact<Instant>, "phases">;
}
