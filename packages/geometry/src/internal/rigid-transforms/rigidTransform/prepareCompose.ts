import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryVector3 } from "../../../math/algebra/AutoMovieGeometryVector3";

/**
 * Prepare the placement in the world of frames given in a parent's frame:
 * `parent · local`.
 *
 * @reference [Drake](https://github.com/RobotLocomotion/drake): the product
 * @param parent The parent's world frame.
 * @returns A reader of the world frame of a frame `local` of the parent, its
 *   rotation renormalised.
 */
export function prepareCompose(
  parent: IAutoMovieRigidTransform,
): (local: IAutoMovieRigidTransform) => IAutoMovieRigidTransform {
  return (local: IAutoMovieRigidTransform): IAutoMovieRigidTransform => ({
    position: AutoMovieGeometryVector3.add(
      parent.position,
      AutoMovieGeometryQuaternion.rotateVector(parent.rotation, local.position),
    ),
    rotation: AutoMovieGeometryQuaternion.normalize(
      AutoMovieGeometryQuaternion.multiply(parent.rotation, local.rotation),
    ),
  });
}
