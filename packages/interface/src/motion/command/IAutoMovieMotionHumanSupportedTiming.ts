import type { IAutoMovieMotionHumanPreparedTiming } from "./IAutoMovieMotionHumanPreparedTiming";

/**
 * A prepared clock whose support must succeed before dependent parts can run.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanSupportedTiming extends Pick<
  IAutoMovieMotionHumanPreparedTiming,
  "command"
> {
  /**
   * On support failure, retain any playable base to its realized end with
   * empty planned events. Apply the same fallback to a failed continuation
   * that supplied no preview.
   */
  readonly type: "supported";

  /**
   * Omit the phase events at final publication or defer that decision to
   * the binding. The support and every timed operation use the full clock.
   * Events emitted by the operations themselves remain observable.
   */
  readonly events?: "omit" | "bound";
}
