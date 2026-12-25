import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryVector3 } from "../../../math/algebra/AutoMovieGeometryVector3";

/**
 * Prepare the parent frame that puts a child, held at a frame in its parent,
 * at a world frame: `world · local⁻¹`, so
 * `prepareCompose(prepareParent(local)(world))(local)` is `world`. Use it to place a carrier (a hand, a holster) so the thing it
 * holds lands where it must.
 *
 * @reference [Drake](https://github.com/RobotLocomotion/drake): the product with an
 * inverse
 * @param local The child's frame in its parent's frame.
 * @returns A reader of the parent's world frame for the child's destination
 *   `world`, its rotation renormalised.
 */
export function prepareParent(
  local: IAutoMovieRigidTransform,
): (world: IAutoMovieRigidTransform) => IAutoMovieRigidTransform {
  const inverse: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.inverse(
    local.rotation,
  );
  return (world: IAutoMovieRigidTransform): IAutoMovieRigidTransform => {
    const rotation: IAutoMovieQuaternion =
      AutoMovieGeometryQuaternion.normalize(
        AutoMovieGeometryQuaternion.multiply(world.rotation, inverse),
      );
    return {
      position: AutoMovieGeometryVector3.subtract(
        world.position,
        AutoMovieGeometryQuaternion.rotateVector(rotation, local.position),
      ),
      rotation,
    };
  };
}
