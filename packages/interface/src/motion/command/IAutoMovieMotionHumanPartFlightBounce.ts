import type { IAutoMovieMotionHumanFlight } from "../human/templates/locomotion/IAutoMovieMotionHumanFlight";

/** Rebound on the spring bed and retain any playable prefix. */
export interface IAutoMovieMotionHumanPartFlightBounce<
  Instant extends string = string,
> {
  /** Bind the operation only after its prerequisites succeed. */
  readonly type: "flightBounce";

  /** Live arguments resolved on the enclosing action clock. */
  readonly props: Omit<IAutoMovieMotionHumanFlight.IBounce<Instant>, "phases">;
}
