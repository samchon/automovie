import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMotionHumanContactWindow } from "./IAutoMovieMotionHumanContactWindow";

/**
 * A held point in the foot's rest frame relative to its ankle joint.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export interface IAutoMovieMotionHumanContactWindowSocketPoint
  extends IAutoMovieMotionHumanContactWindow.ISocketSelection {
  /** Discriminant of the explicit point. */
  type: "point";

  /** The point in the foot's rest frame relative to the ankle, metres. */
  point: IAutoMovieVector3;

  /** Never present: an explicit point names no socket. */
  name?: never;
}
