import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { AutoMovieCoreQuaternion } from "../../../math/algebra/AutoMovieCoreQuaternion";
import { AutoMovieCoreVector3 } from "../../../math/algebra/AutoMovieCoreVector3";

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
    position: AutoMovieCoreVector3.add(
      parent.position,
      AutoMovieCoreQuaternion.rotateVector(parent.rotation, local.position),
    ),
    rotation: AutoMovieCoreQuaternion.normalize(
      AutoMovieCoreQuaternion.multiply(parent.rotation, local.rotation),
    ),
  });
}
