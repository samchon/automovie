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
  const dx: number = x / divisor;
  const dy: number = y / divisor;
  const dz: number = z / divisor;
  // Length of an axis already scaled to keep its squares representable.
  const length: number = Math.sqrt(dx * dx + dy * dy + dz * dz);
  if (length === 0) return identity;
  const ux: number = dx / length;
  const uy: number = dy / length;
  const uz: number = dz / length;
  const halfDegToRad: number = DEG2RAD * 0.5;
  return (angleDeg: number): IAutoMovieQuaternion => {
    if (angleDeg === 0) return { x: 0, y: 0, z: 0, w: 1 };
    const half: number = angleDeg * halfDegToRad;
    const s: number = Math.sin(half);
    return {
      x: ux * s,
      y: uy * s,
      z: uz * s,
      w: Math.cos(half),
    };
  };
}
