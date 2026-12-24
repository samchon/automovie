import type { IAutoMovieMotionPerformance } from "../IAutoMovieMotionPerformance";

/**
 * Test the struck region of a placed action.
 *
 * Refuse an action that misses the performer.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanAgainstStrikes {
  readonly type: "strikes";

  /** The anchor of the other performer's action. */
  readonly against: IAutoMovieMotionPerformance.IActionKey;

  /**
   * Select the head or a region with no side of the body.
   */
  readonly region: "head" | "median";
}
