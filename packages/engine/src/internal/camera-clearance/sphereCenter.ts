import { IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";

/**
 * Camera-local sphere centre carried into one resolved camera state.
 */
export function sphereCenter(
  transform: IAutoMovieTransform,
  center: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.add(
    transform.translation,
    AutoMovieEngineQuaternion.rotateVector(transform.rotation, {
      x: center.x * transform.scale.x,
      y: center.y * transform.scale.y,
      z: center.z * transform.scale.z,
    }),
  );
}
