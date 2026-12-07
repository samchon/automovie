import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";

/**
 * The mirror plane's world +Y normal as a half-turn quaternion.
 */
export function mirrorHalfTurn(frame: IAutoMovieRigidTransform): IAutoMovieQuaternion {
  const normal = AutoMovieEngineVector3.normalize(
    AutoMovieEngineQuaternion.rotateVector(frame.rotation, {
      x: 0,
      y: 1,
      z: 0,
    }),
  );
  return { ...normal, w: 0 };
}
