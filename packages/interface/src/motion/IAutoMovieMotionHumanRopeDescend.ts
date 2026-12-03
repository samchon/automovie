import type { IAutoMovieMotionHumanRope } from "./IAutoMovieMotionHumanRope";
import type { IAutoMovieMotionManner } from "./IAutoMovieMotionManner";

/** Descend an upright rope to the floor. */
export interface IAutoMovieMotionHumanRopeDescend {
  /** Discriminant: a rope descent. */
  kind: "descend";

  /** Subject of the fixed rope prop. */
  rope: string;

  /** Id of its upright `bar` affordance. */
  line: string;

  /** The technique; `rappel` when absent. */
  style?: IAutoMovieMotionHumanRope.Descent;

  /**
   * The fastest the hands may move down the rope, metres per second; the
   * defaults key `rope.descent` when absent. A move takes the larger of one
   * beat (`rope.beat`) and twice the step (`rope.step` arm lengths) over this
   * speed: a faster bound than the beat allows changes nothing, a slower one
   * stretches the descent. A controlled descent, not a slide.
   */
  speed?: number;

  /** The performer's manner, which varies each move's beat. */
  manner?: IAutoMovieMotionManner;
}
