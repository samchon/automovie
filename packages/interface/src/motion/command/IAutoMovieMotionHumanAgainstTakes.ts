import type { IAutoMovieMotionPerformance } from "../IAutoMovieMotionPerformance";

/** Whether the other action lets the parry that meets it take its blade. */
export interface IAutoMovieMotionHumanAgainstTakes {
  readonly type: "takes";

  /** The anchor of the other performer's action. */
  readonly against: IAutoMovieMotionPerformance.IActionKey;
}
