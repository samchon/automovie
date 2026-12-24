import type { IAutoMovieMotionHumanSupport } from "../human/support/IAutoMovieMotionHumanSupport";

/**
 * A way into a support sequence from one rest the performer may be entered in.
 *
 * State one route for each rest, the most specific first. The compiler reads
 * what bears the performer as the action is entered and takes the first route
 * whose parts all bear.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanEnteredRoute {
  /** The parts that bear in the rest. An empty list matches every entry. */
  readonly from: readonly IAutoMovieMotionHumanSupport.Part[];

  /** The stances passed before the sequence; none when it starts in the rest. */
  readonly stances: readonly IAutoMovieMotionHumanSupport.IStance[];
}
