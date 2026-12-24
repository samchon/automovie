import type { IAutoMovieMotionHumanReach } from "../human/reach/IAutoMovieMotionHumanReach";

/**
 * Fit an arm through a specified contact instant.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartReachStrike<
  Instant extends string = string,
> {
  /** Native operation selected by the declaration. */
  readonly type: "reachStrike";

  /** Live inputs read when this operation is reached. */
  readonly props: Omit<IAutoMovieMotionHumanReach.IStrike<Instant>, "phases">;
}
