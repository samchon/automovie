import type { IAutoMovieMotionPerformance } from "../IAutoMovieMotionPerformance";

/**
 * The performer's side that another placed action strikes: the struck
 * region's own side, or for a central region the side the acting limb comes
 * in on.
 */
export interface IAutoMovieMotionHumanSideRuleIncoming {
  readonly type: "incoming";

  /** The anchor of the other performer's action. */
  readonly against: IAutoMovieMotionPerformance.IActionKey;

  /** Take the side that is not struck. */
  readonly other?: true;
}
