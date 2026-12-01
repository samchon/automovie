import { IAutoMovieVector3 } from "@automovie/interface";
import type { IAutoMovieQuaternion } from "@automovie/interface";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";

/*
 * A world point expressed in the frame at `origin` whose inverse orientation is
 * given.
 */
export function localPosition(
  point: IAutoMovieVector3,
  origin: IAutoMovieVector3,
  inverseOrientation: IAutoMovieQuaternion,
): IAutoMovieVector3 {
  return AutoMovieEngineQuaternion.rotateVector(
    inverseOrientation,
    AutoMovieEngineVector3.subtract(point, origin),
  );
}
