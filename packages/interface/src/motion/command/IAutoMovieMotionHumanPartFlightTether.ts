import type { IAutoMovieMotionHumanFlight } from "../human/templates/locomotion/IAutoMovieMotionHumanFlight";

/** Fall and rebound on a virtual elastic cord. */
export interface IAutoMovieMotionHumanPartFlightTether<
  Instant extends string = string,
> {
  /** The human operation to prepare. */
  readonly type: "flightTether";

  /** The composition supplies the phase clock when it places the operation. */
  readonly props: Omit<IAutoMovieMotionHumanFlight.ITether<Instant>, "phases">;
}
