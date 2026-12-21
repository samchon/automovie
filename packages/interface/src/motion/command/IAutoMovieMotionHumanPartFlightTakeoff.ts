import type { IAutoMovieMotionHumanFlight } from "../human/templates/locomotion/IAutoMovieMotionHumanFlight";

/** Push off the bearing feet into a launch, from a stance or a touchdown. */
export interface IAutoMovieMotionHumanPartFlightTakeoff<
  Instant extends string = string,
> {
  /** The operation that produces the part. */
  readonly type: "flightTakeoff";

  /** The feet, the launch, the crouch and the instants on the clock. */
  readonly props: IAutoMovieMotionHumanFlight.ITakeoff<Instant> & {
    /** Preferred and maximum knee flexion in degrees for a push without a fixed depth. */
    readonly stroke?: { readonly preferred: number; readonly maximum: number };
  };
}
