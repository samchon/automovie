import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

/**
 * Read a quaternion's world heading with the push's original +Z convention.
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
