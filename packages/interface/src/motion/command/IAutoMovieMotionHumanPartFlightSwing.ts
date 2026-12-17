import type { IAutoMovieMotionHumanFlight } from "../human/templates/locomotion/IAutoMovieMotionHumanFlight";

/** Release the rope on the pendulum course and land. */
export interface IAutoMovieMotionHumanPartFlightSwing<
  Instant extends string = string,
> {
  /** Bind the operation only after its prerequisites succeed. */
  readonly type: "flightSwing";

  /** Live arguments resolved on the enclosing action clock. */
  readonly props: Omit<IAutoMovieMotionHumanFlight.ISwing<Instant>, "phases">;
}
