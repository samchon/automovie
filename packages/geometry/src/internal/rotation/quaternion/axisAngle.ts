import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { quaternionNormalizationDivisor } from "../quaternionNormalizationDivisor";
import { identity } from "./identity";
import { turnAboutScaledAxis } from "./turnAboutScaledAxis";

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
  return length === 0
    ? identity()
    : turnAboutScaledAxis({ x: dx, y: dy, z: dz }, length, angleDeg);
}
