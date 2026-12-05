import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * World heading of a yaw, used by the support's directional reads.
 * Returns: The reader of the heading, at the yaw.
 */
export function prepareHumanBalanceReadingHeading(): (
  yaw: number,
) => IAutoMovieVector3 {
  const about: (angle: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  return (yaw: number): IAutoMovieVector3 =>
    AutoMovieEngineQuaternion.rotateVector(about(yaw), { x: 0, y: 0, z: 1 });
}
