import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryVector3 } from "../../../math/algebra/AutoMovieGeometryVector3";

/**
 * Prepare the reading of world frames in a parent's frame: `parent⁻¹ ·
 * world`, the inverse of {@link prepareCompose}, so
 * `prepareCompose(parent)(prepareRelative(parent)(world))` is `world`.
 *
 * @reference [Drake](https://github.com/RobotLocomotion/drake): the product with an
 * inverse
 * @param parent The parent's world frame.
 * @returns A reader of a frame `world` in the parent's frame, its rotation
 *   renormalised.
 */
export function prepareRelative(
  parent: IAutoMovieRigidTransform,
): (world: IAutoMovieRigidTransform) => IAutoMovieRigidTransform {
  const inverse: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.inverse(
    parent.rotation,
  );
  return (world: IAutoMovieRigidTransform): IAutoMovieRigidTransform => ({
    position: AutoMovieGeometryQuaternion.rotateVector(
      inverse,
      AutoMovieGeometryVector3.subtract(world.position, parent.position),
    ),
    rotation: AutoMovieGeometryQuaternion.normalize(
      AutoMovieGeometryQuaternion.multiply(inverse, world.rotation),
    ),
  });
}
