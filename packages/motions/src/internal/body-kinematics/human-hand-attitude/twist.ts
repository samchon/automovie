import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The turn of a rotation about a unit axis, degrees in [-180, 180]: the twist
 * of its swing-twist split, retaining atan2's signed endpoints.
 */
export function twist(
  q: IAutoMovieQuaternion,
  axis: IAutoMovieVector3,
): number {
  const n: IAutoMovieQuaternion = AutoMovieCoreQuaternion.normalize(q);
  const sign: number = n.w < 0 ? -1 : 1;
  return (
    (2 *
      Math.atan2(
        sign * (n.x * axis.x + n.y * axis.y + n.z * axis.z),
        sign * n.w,
      ) *
      180) /
    Math.PI
  );
}
