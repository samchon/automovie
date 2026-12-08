import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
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
  const tilt: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle(
    AutoMovieEngineVector3.cross(UP, normal),
  )((Math.acos(Math.max(-1, Math.min(1, normal.y))) * 180) / Math.PI);
  const carried: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    tilt,
    FORWARD,
  );
  const spin: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle(
    normal,
  )(
    (Math.atan2(
      AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.cross(carried, forward),
        normal,
      ),
      AutoMovieEngineVector3.dot(carried, forward),
    ) *
      180) /
      Math.PI,
  );
  return AutoMovieEngineQuaternion.normalize(
    AutoMovieEngineQuaternion.multiply(spin, tilt),
  );
}
