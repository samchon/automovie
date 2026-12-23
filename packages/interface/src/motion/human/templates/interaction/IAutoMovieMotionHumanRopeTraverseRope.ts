import type { IAutoMovieMotionManner } from "../../../profile/IAutoMovieMotionManner";
import type { IAutoMovieMotionHumanRope } from "./IAutoMovieMotionHumanRope";

/**
 * Cross a level rope hand over hand.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanRopeTraverseRope {
  /** Discriminant: a rope traverse. */
  kind: "traverse";

  /** Subject of the fixed rope prop. */
  rope: string;

  /** Id of its level `bar` affordance. */
  line: string;

  /**
   * How far the hands travel along the rope, metres; positive toward its
   * positive axis.
   */
  along: number;

  /**
   * The hang. `hang` (hands alone) when absent. In a `monkey` crawl, the body
   * turns beneath the rope before hooking its feet on separate sections, one
   * foot length apart where the rope allows it.
   */
  style?: IAutoMovieMotionHumanRope.Traverse;

  /** The performer's manner, which varies each move's beat. */
  manner?: IAutoMovieMotionManner;
}
