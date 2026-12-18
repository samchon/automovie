import type { IAutoMovieMotionHumanFlight } from "../human/templates/locomotion/IAutoMovieMotionHumanFlight";

/** Bind a trampoline bout to the performer and bed. */
export interface IAutoMovieMotionHumanPartFlightBounce<Instant extends string = string> {
  /** The human operation to prepare. */
  readonly type: "flightBounce";

  /** The composition supplies the phase clock when it places the operation. */
  readonly props: Omit<IAutoMovieMotionHumanFlight.IBounce<Instant>, "phases">;
}
