import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { FORWARD } from "../reference-frames/FORWARD";
import { UP } from "../reference-frames/UP";

/**
 * The rotation taking +Y to a unit normal and +Z to a unit direction square
 * to it: the shortest turn of +Y onto the normal, then the turn about the
 * normal that brings the carried +Z onto the direction.
 */
export function basis(
  normal: IAutoMovieVector3,
  forward: IAutoMovieVector3,
): IAutoMovieQuaternion {
  const tilt: IAutoMovieQuaternion = AutoMovieCoreQuaternion.prepareAxisAngle(
    AutoMovieCoreVector3.cross(UP, normal),
  )((Math.acos(Math.max(-1, Math.min(1, normal.y))) * 180) / Math.PI);
  const carried: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    tilt,
    FORWARD,
  );
  const spin: IAutoMovieQuaternion = AutoMovieCoreQuaternion.prepareAxisAngle(
    normal,
  )(
    (Math.atan2(
      AutoMovieCoreVector3.dot(
        AutoMovieCoreVector3.cross(carried, forward),
        normal,
      ),
      AutoMovieCoreVector3.dot(carried, forward),
    ) *
      180) /
      Math.PI,
  );
  return AutoMovieCoreQuaternion.normalize(
    AutoMovieCoreQuaternion.multiply(spin, tilt),
  );
}
