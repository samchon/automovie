import { identity } from "./identity";
import { DEG2RAD } from "./DEG2RAD";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { quaternionNormalizationDivisor } from "../quaternionNormalizationDivisor";

/**
 * Snapshot an axis and return a function that builds its right-handed rotation
 * for each angle in degrees.
 *
 * The axis may have any finite nonzero magnitude. Later changes to the axis
 * do not change the reader. A zero axis yields identity and every sample is a
 * fresh quaternion.
 */
export function prepareAxisAngle(
  axis: IAutoMovieVector3,
): (angleDeg: number) => IAutoMovieQuaternion {
  const x: number = axis.x;
  const y: number = axis.y;
  const z: number = axis.z;
  const divisor: number = quaternionNormalizationDivisor(x, y, z);
  const direction: IAutoMovieVector3 = {
    x: x / divisor,
    y: y / divisor,
    z: z / divisor,
  };
  const length: number = axisLength(direction);
  if (length === 0) return identity;
  return (angleDeg: number): IAutoMovieQuaternion => {
    const half: number = (angleDeg * DEG2RAD) / 2;
    const s: number = Math.sin(half) / length;
    return {
      x: direction.x * s,
      y: direction.y * s,
      z: direction.z * s,
      w: Math.cos(half),
    };
  };
}

/**
 * Length of an axis already scaled to keep its squares representable.
 */
function axisLength(axis: IAutoMovieVector3): number {
  return Math.sqrt(axis.x * axis.x + axis.y * axis.y + axis.z * axis.z);
}
