import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieCoreQuaternion } from "../../math/algebra/AutoMovieCoreQuaternion";
import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";

/**
 * The mirror plane's world +Y normal as a half-turn quaternion.
 */
export function mirrorHalfTurn(
  frame: IAutoMovieRigidTransform,
): IAutoMovieQuaternion {
  const normal = AutoMovieCoreVector3.normalize(
    AutoMovieCoreQuaternion.rotateVector(frame.rotation, {
      x: 0,
      y: 1,
      z: 0,
    }),
  );
  return { ...normal, w: 0 };
}
