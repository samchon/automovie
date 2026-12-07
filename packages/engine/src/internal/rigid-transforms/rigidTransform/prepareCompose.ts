import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../../math/AutoMovieEngineVector3";

/**
 * Prepare the placement in the world of frames given in a parent's frame:
 * `parent · local`.
 *
 * @param parent The parent's world frame.
 * @returns A reader of the world frame of a frame `local` of the parent, its
 *   rotation renormalised.
 */
export function prepareCompose(
  parent: IAutoMovieRigidTransform,
): (local: IAutoMovieRigidTransform) => IAutoMovieRigidTransform {
  return (local: IAutoMovieRigidTransform): IAutoMovieRigidTransform => ({
    position: AutoMovieEngineVector3.add(
      parent.position,
      AutoMovieEngineQuaternion.rotateVector(parent.rotation, local.position),
    ),
    rotation: AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(parent.rotation, local.rotation),
    ),
  });
}
