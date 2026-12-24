import type { IAutoMovieMotionHumanRopeClimb } from "../locomotion/IAutoMovieMotionHumanRopeClimb";
import type { IAutoMovieMotionHumanRopeDescend } from "./IAutoMovieMotionHumanRopeDescend";
import type { IAutoMovieMotionHumanRopeSwing } from "./IAutoMovieMotionHumanRopeSwing";
import type { IAutoMovieMotionHumanRopeTraverseRope } from "./IAutoMovieMotionHumanRopeTraverseRope";

/**
 * Crossing on an anchored rope: climbing it hand over hand with a foot lock,
 * descending it in alternating steps, a final rappel transfer or a bounded
 * slide, traversing a horizontal rope hanging or in a monkey crawl, and
 * swinging on it to a named landing.
 *
 * The rope is a fixed prop's `bar` affordance, a taut line between its two
 * ends: upright for a climb, a descent or a swing, whose upper end is the
 * anchor, and level for a traverse. The rope's grips and foot lock reference
 * that line. The final rappel transfers the lock to the floor. A rope too
 * short for the request or a nonpositive descent rate is refused.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanRope {
  /** `rappel` transfers to the floor; `fastRope` slides and stops on the line. */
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
