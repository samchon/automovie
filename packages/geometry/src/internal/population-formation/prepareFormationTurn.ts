import type {
  IAutoMovieFormationMotionState,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";

/** The world rotation a unit's state adds to everything that stands in it. */
export function prepareFormationTurn(
  motion: IAutoMovieFormationMotionState,
  yaw: (degrees: number) => IAutoMovieQuaternion,
): IAutoMovieQuaternion {
  const heading: IAutoMovieQuaternion = yaw(motion.facingOffsetDeg);
  return motion.tilt === undefined
    ? heading
    : AutoMovieGeometryQuaternion.multiply(motion.tilt, heading);
}
