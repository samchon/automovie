import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The part of a turn about one unit axis, radians from above `-π` to `π`, or `null` where
 * it has none: after half a turn about a direction square to the axis.
 */
export function turnAbout(
  { x, y, z, w }: IAutoMovieQuaternion,
  axis: IAutoMovieVector3,
): number | null {
  const part: number = x * axis.x + y * axis.y + z * axis.z;
  if (Math.sqrt(part * part + w * w) < ROUNDING) return null;
  const sign: number = w < 0 || (w === 0 && part < 0) ? -1 : 1;
  return 2 * AutoMovieGeometryMath.atan2(sign * part, sign * w);
}

/** Length below which the part of a unit quaternion about an axis is rounding alone. */
const ROUNDING = 1e-12;
