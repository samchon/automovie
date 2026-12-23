import type { IAutoMovieMotionHumanSideRule } from "./IAutoMovieMotionHumanSideRule";

/**
 * The hand that holds a prop as the action is entered, or the other one.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanSideRuleHolder {
  readonly type: "holder";

  /** The held prop's subject. */
  readonly prop: string;

  /**
   * The person holding the prop when the action starts.
   *
   * Read the displayed holder. Omit to use the performer.
   */
  readonly of?: string;

  /** Take the hand that does not hold it. */
  readonly other?: true;

  /**
   * Resolve a shared or absent grip. Without a decision the side read fails.
   */
  readonly otherwise?: IAutoMovieMotionHumanSideRule;
}
