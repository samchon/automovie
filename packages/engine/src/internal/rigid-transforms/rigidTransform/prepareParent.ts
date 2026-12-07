import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../../math/AutoMovieEngineVector3";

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
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    local.rotation,
  );
  return (world: IAutoMovieRigidTransform): IAutoMovieRigidTransform => {
    const rotation: IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(world.rotation, inverse),
      );
    return {
      position: AutoMovieEngineVector3.subtract(
        world.position,
        AutoMovieEngineQuaternion.rotateVector(rotation, local.position),
      ),
      rotation,
    };
  };
}
