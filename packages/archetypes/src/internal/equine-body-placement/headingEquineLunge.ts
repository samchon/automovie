import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A placement's heading, degrees, 0 along +Z, positive toward +X.
 * @param placement The placement.
 * @returns The heading, in (-180, 180].
 */
export function headingEquineLunge(placement: IAutoMovieTransform): number {
  const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    placement.rotation,
    { x: 0, y: 0, z: 1 },
  );
  return (Math.atan2(forward.x, forward.z) * 180) / Math.PI;
}
