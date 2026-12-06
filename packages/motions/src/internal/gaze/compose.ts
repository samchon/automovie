import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

/**
 * `local` carried by `base`: `base · local`.
 */
export function compose(
  base: IAutoMovieRigidTransform,
  local: IAutoMovieRigidTransform,
): IAutoMovieRigidTransform {
  return {
    position: AutoMovieEngineVector3.add(
      base.position,
      AutoMovieEngineQuaternion.rotateVector(base.rotation, local.position),
    ),
    rotation: AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(base.rotation, local.rotation),
    ),
  };
}
