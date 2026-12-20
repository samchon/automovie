import type { IAutoMovieMotionHumanSideRule } from "./IAutoMovieMotionHumanSideRule";

/** The foot an interrupted action left in the air, or the one that bears. */
export interface IAutoMovieMotionHumanSideRuleLifted {
  readonly type: "lifted";

  /** Take the foot that bears instead. */
  readonly other?: true;

  /** What decides when both feet bear, or neither does. */
  readonly otherwise: IAutoMovieMotionHumanSideRule;
}
