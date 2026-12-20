import type { IAutoMovieMotionHumanSideRule } from "./IAutoMovieMotionHumanSideRule";

/** The hand that holds a prop as the action is entered, or the other one. */
export interface IAutoMovieMotionHumanSideRuleHolder {
  readonly type: "holder";

  /** The held prop's subject. */
  readonly prop: string;

  /**
   * The person whose hand holds it, read from the prop's displayed holder as
   * the action is entered; the performer when absent.
   */
  readonly of?: string;

  /** Take the hand that does not hold it. */
  readonly other?: true;

  /**
   * Resolve a shared or absent grip. Without a decision the side read fails.
   */
  readonly otherwise?: IAutoMovieMotionHumanSideRule;
}
