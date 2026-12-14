import { IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";

import { rotateVector } from "../rotation/quaternion";
import { add } from "../vectors/vector3";

/**
 * Camera-local sphere centre carried into one resolved camera state.
 */
export function sphereCenter(
  transform: IAutoMovieTransform,
  center: IAutoMovieVector3,
): IAutoMovieVector3 {
  return add(
    transform.translation,
    rotateVector(transform.rotation, {
      x: center.x * transform.scale.x,
      y: center.y * transform.scale.y,
      z: center.z * transform.scale.z,
    }),
  );
}
