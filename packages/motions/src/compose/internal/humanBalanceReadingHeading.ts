import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

/*
 * World heading of a yaw, used by the support's directional reads.
 */
export function humanBalanceReadingHeading(yaw: number): IAutoMovieVector3 {
  return AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.fromAxisAngle({ x: 0, y: 1, z: 0 }, yaw),
    { x: 0, y: 0, z: 1 },
  );
}
