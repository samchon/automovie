import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** The run's +X in world space. */
export function runDirection(
  rotation: IAutoMovieQuaternion,
): IAutoMovieVector3 {
  return AutoMovieCoreVector3.normalize(
    AutoMovieCoreQuaternion.rotateVector(rotation, { x: 1, y: 0, z: 0 }),
  );
}
