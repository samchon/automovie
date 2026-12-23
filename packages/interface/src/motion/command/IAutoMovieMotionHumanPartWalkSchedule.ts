import type { IAutoMovieMotionHumanWalkParams } from "../human/templates/locomotion/IAutoMovieMotionHumanWalkParams";

/**
 * Walk the entire action on the route's natural clock, without retiming.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartWalkSchedule {
  /** The operation that produces the complete foot schedule. */
  readonly type: "walkSchedule";

  /** Floor route and gait choices. The operation supplies its own duration. */
  readonly props: IAutoMovieMotionHumanWalkParams;
}
