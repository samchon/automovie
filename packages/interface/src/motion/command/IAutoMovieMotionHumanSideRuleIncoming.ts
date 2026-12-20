import type { IAutoMovieMotionPerformance } from "../IAutoMovieMotionPerformance";

/**
 * The side struck by another placed action.
 *
 * Use the struck region's own side. For a central region use the side from
 * which the acting limb approaches.
 */
export interface IAutoMovieMotionHumanSideRuleIncoming {
  readonly type: "incoming";

  /** The anchor of the other performer's action. */
  readonly against: IAutoMovieMotionPerformance.IActionKey;

  /** Take the side that is not struck. */
  readonly other?: true;
}
