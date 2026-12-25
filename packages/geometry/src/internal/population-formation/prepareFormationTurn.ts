import type {
  IAutoMovieFormationMotionState,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { UP } from "../vectors/vector3/UP";

/** The world rotation a unit's state adds to everything that stands in it. */
export function prepareFormationTurn(
  motion: IAutoMovieFormationMotionState,
): IAutoMovieQuaternion {
  const heading: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.prepareAxisAngle(
    UP,
  )(motion.facingOffsetDeg);
  return motion.tilt === undefined
    ? heading
    : AutoMovieGeometryQuaternion.multiply(motion.tilt, heading);
}
