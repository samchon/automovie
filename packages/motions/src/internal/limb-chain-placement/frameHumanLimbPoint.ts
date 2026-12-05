import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanLimbFitFrame,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A world point in the frame.
 * Parameter frame: The frame.
 * Parameter point: The point, world metres.
 * Returns: The point in the frame.
 */
export function frameHumanLimbPoint(
  frame: IAutoMovieMotionHumanLimbFitFrame.IFrame,
  point: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieEngineQuaternion.rotateVector(frame.into, {
    x: point.x - frame.x,
    y: point.y - (frame.y ?? 0),
    z: point.z - frame.z,
  });
}
