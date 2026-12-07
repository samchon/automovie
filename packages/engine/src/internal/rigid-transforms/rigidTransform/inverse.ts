import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../../math/AutoMovieEngineVector3";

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
  const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
    AutoMovieEngineQuaternion.inverse(frame.rotation),
  );
  return {
    position: AutoMovieEngineVector3.scale(
      AutoMovieEngineQuaternion.rotateVector(rotation, frame.position),
      -1,
    ),
    rotation,
  };
}
