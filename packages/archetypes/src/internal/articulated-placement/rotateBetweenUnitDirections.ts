import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Rotate one unit terrain direction to the other with the established axis convention. */
export function rotateBetweenUnitDirections(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
): IAutoMovieQuaternion {
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.cross(from, to);
  return AutoMovieEngineQuaternion.prepareAxisAngle(axis)(
    (Math.atan2(
      AutoMovieEngineVector3.length(axis),
      AutoMovieEngineVector3.dot(from, to),
    ) *
      180) /
      Math.PI,
  );
}
