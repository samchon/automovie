import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMotionFrameTarget } from "../../frame/IAutoMovieMotionFrameTarget";

/**
 * Along a line and back (a saw).
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanRepeatSlide {
  /** The variant's tag: `slide`. */
  type: "slide";
  /** The point the stroke slides through. */
  goal: IAutoMovieMotionFrameTarget;
  /**
   * The line: the held tool's grip-to-face line read through the frame, or a
   * unit vector in the goal's frame.
   */
  along: "line" | IAutoMovieVector3;
  /** The travel each way, metres. */
  travel: number;
}
