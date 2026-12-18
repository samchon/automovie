import type { IAutoMovieMotionHumanFlight } from "../human/templates/locomotion/IAutoMovieMotionHumanFlight";

/** Carry the body through the air, turning if asked, to what it meets. */
export interface IAutoMovieMotionHumanPartFlight<
  Instant extends string = string,
> {
  /** The operation that produces the part. */
  readonly type: "flight";

  /** The launch, the turns, the landing and the instants on the clock. */
  readonly props: IAutoMovieMotionHumanFlight.IAirborne<Instant>;
}
