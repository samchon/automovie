import type { IAutoMovieMotionHumanFlight } from "../human/templates/locomotion/IAutoMovieMotionHumanFlight";

/**
 * Carry the body through the air, turning if asked, to what it meets.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartFlight<
  Instant extends string = string,
> {
  /** The operation that produces the part. */
  readonly type: "flight";

  /** The launch, the turns, the landing and the instants on the clock. */
  readonly props: IAutoMovieMotionHumanFlight.IAirborne<Instant>;
}
