import type { IAutoMovieMotionRootPolicy } from "./IAutoMovieMotionRootPolicy";

/**
 * Repeat a whole action, as an idle, a groove or a pacing loop does. To repeat
 * only a range of its phases, use the binding's `cycle`.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanLoop {
  /**
   * Complete passes through the action. Absent, the passes follow one another
   * until the action is cut, and an action that nothing cuts is refused.
   *
   * @type int64
   * @minimum 1
   */
  readonly count?: number;

  /**
   * How the end of a pass meets the start of the next. `spread` distributes what
   * is left between the two poses over the whole pass, so angle and rate meet at
   * the seam while planted feet stay where they are. The body then keeps its
   * joint ranges and stays out of the floor by the laws of any other motion.
   * `none` leaves the poses as authored.
   */
  readonly closure: "spread" | "none";

  /** What each pass does with the root's own movement. */
  readonly root: IAutoMovieMotionRootPolicy;
}
