import type { IAutoMovieMotionFrameTarget } from "../../../frame/IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionHumanFlight } from "./IAutoMovieMotionHumanFlight";

/**
 * A flight from one point to another under standard gravity.
 *
 * Give exactly one of `apex` and `duration`. A push bound to the same course
 * covers its share of the level travel before the feet leave.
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
   * The highest point above `start`, in metres or as a share of the leg length.
   *
   * @exclusiveMinimum 0
   */
  apex?: number | IAutoMovieMotionHumanFlight.ILegApex;

  /**
   * Seconds from `start` to `end`.
   *
   * @exclusiveMinimum 0
   */
  duration?: number;
}
