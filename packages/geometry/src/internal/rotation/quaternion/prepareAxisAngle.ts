import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { quaternionNormalizationDivisor } from "../quaternionNormalizationDivisor";
import { identity } from "./identity";
import { turnAboutScaledAxis } from "./turnAboutScaledAxis";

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
  const scaled: IAutoMovieVector3 = {
    x: x / divisor,
    y: y / divisor,
    z: z / divisor,
  };
  // Length of an axis already scaled to keep its squares representable.
  const length: number = Math.sqrt(
    scaled.x * scaled.x + scaled.y * scaled.y + scaled.z * scaled.z,
  );
  if (length === 0) return identity;
  return (angleDeg: number): IAutoMovieQuaternion =>
    turnAboutScaledAxis(scaled, length, angleDeg);
}
