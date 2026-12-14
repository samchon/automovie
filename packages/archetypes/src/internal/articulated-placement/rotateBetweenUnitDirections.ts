import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Rotate one unit terrain direction to the other with the established axis convention. */
export function rotateBetweenUnitDirections(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
): IAutoMovieQuaternion {
  const axis: IAutoMovieVector3 = AutoMovieCoreVector3.cross(from, to);
  return AutoMovieCoreQuaternion.prepareAxisAngle(axis)(
    (Math.atan2(
      AutoMovieCoreVector3.length(axis),
      AutoMovieCoreVector3.dot(from, to),
    ) *
      180) /
      Math.PI,
  );
}
