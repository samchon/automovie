import type { IAutoMovieMotionHumanSideRule } from "./IAutoMovieMotionHumanSideRule";

/**
 * The foot an interrupted action left in the air, or the one that bears.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanSideRuleLifted {
  readonly type: "lifted";

  /** Take the foot that bears instead. */
  readonly other?: true;

  /** What decides when both feet bear, or neither does. */
  readonly otherwise: IAutoMovieMotionHumanSideRule;
}
