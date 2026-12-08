import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../../math/AutoMovieEngineVector3";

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
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    parent.rotation,
  );
  return (world: IAutoMovieRigidTransform): IAutoMovieRigidTransform => ({
    position: AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.subtract(world.position, parent.position),
    ),
    rotation: AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(inverse, world.rotation),
    ),
  });
}
