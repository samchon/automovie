import type { IAutoMovieMotionHumanSideRuleDominant } from "./IAutoMovieMotionHumanSideRuleDominant";
import type { IAutoMovieMotionHumanSideRuleHolder } from "./IAutoMovieMotionHumanSideRuleHolder";
import type { IAutoMovieMotionHumanSideRuleIncoming } from "./IAutoMovieMotionHumanSideRuleIncoming";
import type { IAutoMovieMotionHumanSideRuleLifted } from "./IAutoMovieMotionHumanSideRuleLifted";
import type { IAutoMovieMotionHumanSideRuleStance } from "./IAutoMovieMotionHumanSideRuleStance";
import type { IAutoMovieMotionHumanSideRuleStrain } from "./IAutoMovieMotionHumanSideRuleStrain";
import type { IAutoMovieMotionHumanSideRuleToward } from "./IAutoMovieMotionHumanSideRuleToward";

/**
 * Select the acting side when the performer enters the action.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export type IAutoMovieMotionHumanSideRule =
  | IAutoMovieMotionHumanSideRuleStance
  | IAutoMovieMotionHumanSideRuleDominant
  | IAutoMovieMotionHumanSideRuleHolder
  | IAutoMovieMotionHumanSideRuleIncoming
  | IAutoMovieMotionHumanSideRuleLifted
  | IAutoMovieMotionHumanSideRuleStrain
  | IAutoMovieMotionHumanSideRuleToward;
