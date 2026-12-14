import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The turn about the vertical that carries +Z onto a rotation's forward
 * direction on the floor.
 */
export function yawEquineFallArchetype(
  rotation: IAutoMovieQuaternion,
): IAutoMovieQuaternion {
  const forward: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    rotation,
    {
      x: 0,
      y: 0,
      z: 1,
    },
  );
  return AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
    (Math.atan2(forward.x, forward.z) * 180) / Math.PI,
  );
}
