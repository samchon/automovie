import type { IAutoMovieMotionManner } from "../../../profile/IAutoMovieMotionManner";
import type { IAutoMovieMotionHumanRope } from "./IAutoMovieMotionHumanRope";

/**
 * Descend an upright rope, with a landing or a held position on the line.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanRopeDescend {
  /** Discriminant: a rope descent. */
  kind: "descend";

  /** Subject of the fixed rope prop. */
  rope: string;

  /** Id of its upright `bar` affordance. */
  line: string;

  /**
   * `rappel` lands from a near-floor foot lock on a fixed upright rope.
   * It retains the one entered braking hand at its material station until
   * both feet bear on the level floor. `fastRope` slides an already established
   * two-hand and two-foot bearing pose down a stationary line and stops above
   * the floor, still hanging. Omit for the alternating two-hand descent.
   */
  style?: IAutoMovieMotionHumanRope.Descent;

  /**
   * The positive descent rate in metres per second, from `rope.descent` when
   * omitted. In `fastRope`, this is the peak speed of the rest-to-rest slide.
   * Each stepping transfer lasts at least `rope.beat`. The terminal rappel
   * sets the duration from the foot's drop divided by this rate. The
   * alternating descent uses twice the rope step instead.
   *
   * @exclusiveMinimum 0
   */
  speed?: number;

  /**
   * Positive travel along the line in metres, required for `fastRope`.
   *
   * @exclusiveMinimum 0
   */
  distance?: number;

  /** The performer's manner, which varies each stepping transfer's beat. */
  manner?: IAutoMovieMotionManner;
}
