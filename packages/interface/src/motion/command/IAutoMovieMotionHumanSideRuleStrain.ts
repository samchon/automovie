import type { IAutoMovieMotionHumanReach } from "../human/reach/IAutoMovieMotionHumanReach";
import type { IAutoMovieMotionHumanSideRule } from "./IAutoMovieMotionHumanSideRule";

/**
 * The hand that a goal strains less.
 *
 * Where neither hand reaches, the hand with the larger remaining reach acts.
 * A tie needs an explicit decision.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanSideRuleStrain {
  readonly type: "strain";

  /** The goal the two hands are compared on, read as the action is entered. */
  readonly goal: Omit<IAutoMovieMotionHumanReach.ISide, "time">;

  /** Resolve an equal measurement. Without a decision the side read fails. */
  readonly otherwise?: IAutoMovieMotionHumanSideRule;
}
