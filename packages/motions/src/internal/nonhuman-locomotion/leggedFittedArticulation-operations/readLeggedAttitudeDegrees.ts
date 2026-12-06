import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieQuaternion } from "@automovie/interface";

/** The angle between two attitudes, degrees. */
export function readLeggedAttitudeDegrees(
  from: IAutoMovieQuaternion,
  to: IAutoMovieQuaternion,
): number {
  return (AutoMovieEngineQuaternion.angle(from, to) * 180) / Math.PI;
}
