import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionContactFreedomRing,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A ring's rim tangent in the hand's frame: across the axis and the
 * direction to the centre.
 */
export function tangent(
  freedom: IAutoMovieMotionContactFreedomRing,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.cross(freedom.axis, freedom.inward),
  );
}
