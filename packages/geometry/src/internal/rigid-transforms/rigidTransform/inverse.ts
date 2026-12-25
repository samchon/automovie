import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryVector3 } from "../../../math/algebra/AutoMovieGeometryVector3";

/**
 * Invert a frame: the frame of the parent read in this one, so
 * `prepareCompose(frame)(inverse(frame))` is the identity.
 *
 * @reference [Drake](https://github.com/RobotLocomotion/drake): the inverse
 * @param frame The frame.
 * @returns The inverse frame, its rotation renormalised.
 */
export function inverse(
  frame: IAutoMovieRigidTransform,
): IAutoMovieRigidTransform {
  const rotation: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.normalize(
    AutoMovieGeometryQuaternion.inverse(frame.rotation),
  );
  return {
    position: AutoMovieGeometryVector3.scale(
      AutoMovieGeometryQuaternion.rotateVector(rotation, frame.position),
      -1,
    ),
    rotation,
  };
}
