import type { IAutoMovieMotionHumanReach } from "../human/reach/IAutoMovieMotionHumanReach";

/**
 * Aim the index finger and optionally relax it on the action clock.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartReachPoint<
  Instant extends string = string,
> {
  /** Bind this operation after its prerequisites have run. */
  readonly type: "reachPoint";

  /** Live arguments on the enclosing action clock. */
  readonly props: Omit<IAutoMovieMotionHumanReach.IPoint<Instant>, "phases">;
}
