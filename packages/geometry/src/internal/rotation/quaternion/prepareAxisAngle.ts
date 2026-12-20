import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { quaternionNormalizationDivisor } from "../quaternionNormalizationDivisor";
import { DEG2RAD } from "./DEG2RAD";
import { identity } from "./identity";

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
  const unit: boolean = length === 1;
  const zx: number = dx * 0;
  const zy: number = dy * 0;
  const zz: number = dz * 0;
  return (angleDeg: number): IAutoMovieQuaternion => {
    if (angleDeg === 0 && 1 / angleDeg > 0)
      return { x: zx, y: zy, z: zz, w: 1 };
    const half: number = (angleDeg * DEG2RAD) / 2;
    const s: number = unit ? Math.sin(half) : Math.sin(half) / length;
    return {
      x: dx * s,
      y: dy * s,
      z: dz * s,
      w: Math.cos(half),
    };
  };
}
