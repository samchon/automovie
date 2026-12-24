import type { IAutoMovieMotionFrameTarget } from "../../frame/IAutoMovieMotionFrameTarget";

/**
 * An animal's attention to a fixed or moving target over a window, laid over its
 * gait or its postures. The stride, the feet and the trunk stay as they are.
 *
 * Outside the window the links keep their own carriage.
 *
 * @todo Waits for the engine to play a periodic schedule of contacts for any
 *   number of ends. Then that schedule replaces this gait.
 */
export interface IAutoMovieMotionLeggedAttention {
  /**
   * The links that share the turn, from the trunk outward, such as the neck and
   * the head. The last one faces the target.
   *
   * @minItems 1
   */
  readonly links: readonly string[];

  /** What it faces, read through the whole window. */
  readonly target: IAutoMovieMotionFrameTarget;

  /** The film second the turn begins. */
  readonly start: number;

  /** The film second the links are back at their own carriage. */
  readonly end: number;

  /**
   * Seconds of the turn toward the target, and again of the return; at most half
   * the window.
   *
   * @exclusiveMinimum 0
   */
  readonly ease: number;
}
