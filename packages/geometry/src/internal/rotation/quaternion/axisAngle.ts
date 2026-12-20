import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { quaternionNormalizationDivisor } from "../quaternionNormalizationDivisor";
import { DEG2RAD } from "./DEG2RAD";
import { identity } from "./identity";

/**
 * Build a right-handed axis-angle rotation quaternion directly without
 * allocating a per-axis closure. Bitwise identical to `prepareAxisAngle(axis)(angleDeg)`.
 */
export function axisAngle(
  axis: IAutoMovieVector3,
  angleDeg: number,
): IAutoMovieQuaternion {
  const x: number = axis.x;
  const y: number = axis.y;
  const z: number = axis.z;
  const divisor: number = quaternionNormalizationDivisor(x, y, z);
  const dx: number = x / divisor;
  const dy: number = y / divisor;
  const dz: number = z / divisor;
  const length: number = Math.sqrt(dx * dx + dy * dy + dz * dz);
  if (length === 0) return identity();
  if (angleDeg === 0 && 1 / angleDeg > 0)
    return { x: dx * 0, y: dy * 0, z: dz * 0, w: 1 };
  const half: number = (angleDeg * DEG2RAD) / 2;
  const s: number = length === 1 ? Math.sin(half) : Math.sin(half) / length;
  return {
    x: dx * s,
    y: dy * s,
    z: dz * s,
    w: Math.cos(half),
  };
}
