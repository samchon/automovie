import type { IAutoMovieMotionHumanPhasesGripWidth } from "./IAutoMovieMotionHumanPhasesGripWidth";
import type { IAutoMovieMotionHumanPhasesTravel } from "./IAutoMovieMotionHumanPhasesTravel";

/**
 * A movement that stops on a target, timed by its distance and size.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanPhasesAimed {
  /** The variant's tag. */
  type: "aimed";

  /** The distance travelled: a goal the compiler measures to, or metres. */
  reach: number | IAutoMovieMotionHumanPhasesTravel;

  /**
   * The target's width across the grip or the touch: a grip the compiler
   * measures, or metres; 0 for a point.
   */
  target: number | IAutoMovieMotionHumanPhasesGripWidth;
}
