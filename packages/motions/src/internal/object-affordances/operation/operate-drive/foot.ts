import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanOperateDrive,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The foot of a point on a hinge line: the line's point level with it for the
 * vertical line of a line given without an axis (a door's, the point's own
 * height kept exactly), its projection on the line otherwise.
 * Parameter line: The line.
 * Parameter point: The point.
 * Returns: The foot, world metres.
 */
export function foot(
  line: IAutoMovieMotionHumanOperateDrive.IHinge,
  point: IAutoMovieVector3,
): IAutoMovieVector3 {
  if (line.axis === undefined) return { ...line.point, y: point.y };
  return AutoMovieEngineVector3.add(
    line.point,
    AutoMovieEngineVector3.scale(
      line.axis,
      AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(point, line.point),
        line.axis,
      ),
    ),
  );
}
