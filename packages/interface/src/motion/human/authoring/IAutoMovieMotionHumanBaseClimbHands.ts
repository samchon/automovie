import type { IAutoMovieMotionFrameTarget } from "../../frame/IAutoMovieMotionFrameTarget";

/**
 * Hand-over-hand travel with the body hanging: monkey bars, a rope traverse, a
 * ledge shimmy or trapeze rungs.
 *
 * @todo Waits for the engine to play a declaration of joint tracks, contacts
 *   and constraints over any rig. Then that declaration replaces this type, and
 *   the name of an act is only its title.
 */
export interface IAutoMovieMotionHumanBaseClimbHands {
  /** The variant's tag. */
  type: "hands";

  /**
   * The holds in the order they are taken, at least two. Each is a point on a
   * bar, rope or edge with +Y away from it.
   *
   * @minItems 2
   */
  holds: readonly IAutoMovieMotionFrameTarget[];

  /** Whether the body swings between holds or hangs still; `swing` when absent. */
  body?: "swing" | "still";
}
