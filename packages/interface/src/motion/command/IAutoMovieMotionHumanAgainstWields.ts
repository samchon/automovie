import type { IAutoMovieMotionPerformance } from "../IAutoMovieMotionPerformance";

/**
 * Whether the other action wields a held blade or implement.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanAgainstWields {
  readonly type: "wields";

  /** The anchor of the other performer's action. */
  readonly against: IAutoMovieMotionPerformance.IActionKey;
}
