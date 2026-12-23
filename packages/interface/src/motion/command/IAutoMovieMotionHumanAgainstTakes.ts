import type { IAutoMovieMotionPerformance } from "../IAutoMovieMotionPerformance";

/**
 * Read the explicit `taken` permission of the named action's unique blade
 * strike. Refuse an absent or ambiguous attack. The parry must still meet
 * that blade before it can carry it aside.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanAgainstTakes {
  readonly type: "takes";

  /** The anchor of the other performer's action. */
  readonly against: IAutoMovieMotionPerformance.IActionKey;
}
