import type { IAutoMovieMotionFrameTarget } from "./IAutoMovieMotionFrameTarget";

/**
 * A frame between two targets, read at the same second: its origin
 * `share` of the way from `a`'s origin to `b`'s, its axes `a`'s, `b`'s,
 * the world's, or the acting performer's heading on the floor (`root`), as
 * `axes` says. The shoulders' midpoint a collar is laid at.
 *
 * @todo Not implemented: reading it throws until its body lands.
 */
export interface IAutoMovieMotionFrameTargetBetween {
  /** The variant. */
  type: "between";

  /** The first target. */
  a: IAutoMovieMotionFrameTarget;

  /** The second target. */
  b: IAutoMovieMotionFrameTarget;

  /** How far from `a` toward `b`, 0 to 1; 0.5 when absent. */
  share?: number;

  /** Whose axes the frame takes; `a`'s when absent. */
  axes?: "a" | "b" | "world" | "root";
}
