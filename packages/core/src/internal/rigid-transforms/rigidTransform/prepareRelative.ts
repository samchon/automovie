import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieCoreQuaternion } from "../../../math/algebra/AutoMovieCoreQuaternion";
import { AutoMovieCoreVector3 } from "../../../math/algebra/AutoMovieCoreVector3";

/**
 * Prepare the reading of world frames in a parent's frame: `parent⁻¹ ·
 * world`, the inverse of {@link prepareCompose}, so
 * `prepareCompose(parent)(prepareRelative(parent)(world))` is `world`.
 *
 * @param parent The parent's world frame.
 * @returns A reader of a frame `world` in the parent's frame, its rotation
 *   renormalised.
 */
export function prepareRelative(
  parent: IAutoMovieRigidTransform,
): (world: IAutoMovieRigidTransform) => IAutoMovieRigidTransform {
  const inverse: IAutoMovieQuaternion = AutoMovieCoreQuaternion.inverse(
    parent.rotation,
  );
  return (world: IAutoMovieRigidTransform): IAutoMovieRigidTransform => ({
    position: AutoMovieCoreQuaternion.rotateVector(
      inverse,
      AutoMovieCoreVector3.subtract(world.position, parent.position),
    ),
    rotation: AutoMovieCoreQuaternion.normalize(
      AutoMovieCoreQuaternion.multiply(inverse, world.rotation),
    ),
  });
}
