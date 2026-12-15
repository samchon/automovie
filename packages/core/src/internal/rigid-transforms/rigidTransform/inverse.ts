import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieCoreQuaternion } from "../../../math/algebra/AutoMovieCoreQuaternion";
import { AutoMovieCoreVector3 } from "../../../math/algebra/AutoMovieCoreVector3";

/**
 * Invert a frame: the frame of the parent read in this one, so
 * `prepareCompose(frame)(inverse(frame))` is the identity.
 *
 * @param frame The frame.
 * @returns The inverse frame, its rotation renormalised.
 */
export function inverse(
  frame: IAutoMovieRigidTransform,
): IAutoMovieRigidTransform {
  const rotation: IAutoMovieQuaternion = AutoMovieCoreQuaternion.normalize(
    AutoMovieCoreQuaternion.inverse(frame.rotation),
  );
  return {
    position: AutoMovieCoreVector3.scale(
      AutoMovieCoreQuaternion.rotateVector(rotation, frame.position),
      -1,
    ),
    rotation,
  };
}
