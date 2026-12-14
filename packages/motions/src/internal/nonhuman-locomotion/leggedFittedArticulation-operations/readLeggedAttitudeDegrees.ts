import { AutoMovieCoreQuaternion } from "@automovie/core";
import type { IAutoMovieQuaternion } from "@automovie/interface";

/** The angle between two attitudes, degrees. */
export function readLeggedAttitudeDegrees(
  from: IAutoMovieQuaternion,
  to: IAutoMovieQuaternion,
): number {
  return (AutoMovieCoreQuaternion.angle(from, to) * 180) / Math.PI;
}
