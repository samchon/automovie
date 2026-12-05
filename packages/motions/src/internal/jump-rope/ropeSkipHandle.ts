import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

/**
 * Aim the circular barrel's +Z axis along the displayed grasp's wrapped axis.
 */
export function ropeSkipHandle(
  position: IAutoMovieVector3,
  exit: IAutoMovieVector3,
): IAutoMovieRigidTransform {
  return {
    position,
    rotation:
      exit.x === 0 && exit.y === 0 && exit.z < 0
        ? { x: 1, y: 0, z: 0, w: 0 }
        : AutoMovieEngineQuaternion.normalize({
            x: -exit.y,
            y: exit.x,
            z: 0,
            w: 1 + exit.z,
          }),
  };
}
