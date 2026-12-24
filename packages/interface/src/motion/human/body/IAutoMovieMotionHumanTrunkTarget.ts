import type { IAutoMovieMotionFrameTarget } from "../../frame/IAutoMovieMotionFrameTarget";

/**
 * The horizontal direction from the hips to a frame target's origin, or the
 * opposite direction when `away` is set.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export interface IAutoMovieMotionHumanTrunkTarget {
  /** The variant. */
  type: "target";

  /** The frame target, read by `AutoMovieMotionHumanFrame.at`. */
  target: IAutoMovieMotionFrameTarget;

  /** Lean away from the target instead of toward it; `false` when absent. */
  away?: boolean;

  /**
   * The greatest turn toward the target, degrees. The joints' own ranges alone
   * when absent.
   *
   * @exclusiveMinimum 0
   */
  most?: number;

  /**
   * `frozen` reads the target once, at the window's opening second; `live`
   * reads it at every second, so the lean follows a moving target. `frozen`
   * when absent.
   */
  track?: "frozen" | "live";
}
