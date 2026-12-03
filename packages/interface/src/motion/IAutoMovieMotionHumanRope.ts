import type { IAutoMovieMotionHumanRopeClimb } from "./IAutoMovieMotionHumanRopeClimb";
import type { IAutoMovieMotionHumanRopeDescend } from "./IAutoMovieMotionHumanRopeDescend";
import type { IAutoMovieMotionHumanRopeSwing } from "./IAutoMovieMotionHumanRopeSwing";
import type { IAutoMovieMotionHumanRopeTraverseRope } from "./IAutoMovieMotionHumanRopeTraverseRope";

/**
 * Crossing on an anchored rope: climbing it hand over hand with a foot lock,
 * descending it in a rappel or a fast-rope slide, traversing a horizontal rope
 * hanging or in a monkey crawl, and swinging on it to a named landing. Register
 * `HumanRope.rope` to use it.
 *
 * The rope is a fixed prop's `bar` affordance, a taut line between its two
 * ends: upright for a climb, a descent or a swing, whose upper end is the
 * anchor, and level for a traverse. Every hand and foot contact lies on that
 * line. A rope too short for the request, or a descent faster than its bound,
 * is refused.
 */
export namespace IAutoMovieMotionHumanRope {
  /**
   * How a descent holds the rope: a rappel brakes with one hand, the feet
   * locked; a fast-rope slides with both hands and the feet on the rope.
   */
  export type Descent = "rappel" | "fastRope";

  /**
   * How a traverse hangs: from the hands alone, or with the legs hooked over
   * the rope, a monkey crawl.
   */
  export type Traverse = "hang" | "monkey";

  /** Parameters: one of the four rope crossings. */
  export type IParams =
    | IAutoMovieMotionHumanRopeClimb
    | IAutoMovieMotionHumanRopeDescend
    | IAutoMovieMotionHumanRopeTraverseRope
    | IAutoMovieMotionHumanRopeSwing;
}
