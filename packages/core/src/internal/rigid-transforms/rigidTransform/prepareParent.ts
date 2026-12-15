import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieCoreQuaternion } from "../../../math/algebra/AutoMovieCoreQuaternion";
import { AutoMovieCoreVector3 } from "../../../math/algebra/AutoMovieCoreVector3";

/**
 * Prepare the parent frame that puts a child, held at a frame in its parent,
 * at a world frame: `world · local⁻¹`, so
 * `prepareCompose(prepareParent(local)(world))(local)` is `world`. Use it to place a carrier (a hand, a holster) so the thing it
 * holds lands where it must.
 *
 * @param local The child's frame in its parent's frame.
 * @returns A reader of the parent's world frame for the child's destination
 *   `world`, its rotation renormalised.
 */
export function prepareParent(
  local: IAutoMovieRigidTransform,
): (world: IAutoMovieRigidTransform) => IAutoMovieRigidTransform {
  const inverse: IAutoMovieQuaternion = AutoMovieCoreQuaternion.inverse(
    local.rotation,
  );
  return (world: IAutoMovieRigidTransform): IAutoMovieRigidTransform => {
    const rotation: IAutoMovieQuaternion =
      AutoMovieCoreQuaternion.normalize(
        AutoMovieCoreQuaternion.multiply(world.rotation, inverse),
      );
    return {
      position: AutoMovieCoreVector3.subtract(
        world.position,
        AutoMovieCoreQuaternion.rotateVector(rotation, local.position),
      ),
      rotation,
    };
  };
}
