import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieEngineQuaternion } from "@automovie/engine";

/**
 * A rotation's heading, degrees.
 */
export function heading(rotation: IAutoMovieQuaternion): number {
  const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    rotation,
    {
      x: 0,
      y: 0,
      z: 1,
    },
  );
  return (Math.atan2(forward.x, forward.z) * 180) / Math.PI;
}
