import type { IAutoMovieMotionFrameTarget } from "../../../frame/IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionHumanPhasesScaled } from "../../timing/IAutoMovieMotionHumanPhasesScaled";
import type { IAutoMovieMotionHumanFlight } from "./IAutoMovieMotionHumanFlight";

/**
 * A flight from one point to another under standard gravity.
 *
 * Give exactly one of `apex` and `duration`. A push bound to the same course
 * covers its share of the level travel before the feet leave.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanFlightCourse {
  /** The variant's tag. */
  type: "course";

  /**
   * The point that flies, read at the action's start: the centre of mass, a
   * hand. `support` is the ground under the entered root. The root when absent.
   */
  start?: IAutoMovieMotionFrameTarget | "support";

  /**
   * Where the point arrives, read at the action's start. Straight up and back
   * to its own level when absent.
   */
  end?: IAutoMovieMotionFrameTarget;

  /**
   * Keep the level velocity the body is entered with, as a take-off out of a run
   * with no stated landing spot. Give it without `end`; none when absent.
   */
  travel?: "entered";

  /**
   * The highest point above `start`: metres, a share of the leg length, or hip
   * heights with a share of the level travel.
   *
   * @exclusiveMinimum 0
   */
  apex?:
    | number
    | IAutoMovieMotionHumanFlight.ILegApex
    | IAutoMovieMotionHumanFlight.ITravelApex;

  /**
   * Seconds from `start` to `end`, or seconds that scale with the performer's
   * size.
   *
   * @exclusiveMinimum 0
   */
  duration?: number | IAutoMovieMotionHumanPhasesScaled;
}
