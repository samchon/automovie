import type { IAutoMovieMotionHumanBase } from "../human/authoring/IAutoMovieMotionHumanBase";

/**
 * Walk or run a route with an optional intermediate stop.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartTravel<
  Instant extends string = string,
> {
  /** Prepare the route between two action instants. */
  readonly type: "travel";

  /** Route, gait and instants on the shared clock. */
  readonly props: Omit<IAutoMovieMotionHumanBase.ITravel<Instant>, "phases">;
}
