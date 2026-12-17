import type { IAutoMovieMotionHumanFlight } from "../human/templates/locomotion/IAutoMovieMotionHumanFlight";

/** Fall, slowed by air, a canopy or a line. */
export interface IAutoMovieMotionHumanPartFlightFall<
  Instant extends string = string,
> {
  /** The operation that produces the part. */
  readonly type: "flightFall";

  /** The drag, the canopy or line, the landing and the instants on the clock. */
  readonly props: IAutoMovieMotionHumanFlight.IFall<Instant>;
}
