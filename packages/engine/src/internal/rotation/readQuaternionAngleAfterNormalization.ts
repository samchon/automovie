import type { IAutoMovieQuaternion } from "@automovie/interface";

import { readNormalizedQuaternion } from "./readNormalizedQuaternion";
import { readNormalizedQuaternionScalars } from "./readNormalizedQuaternionScalars";
import { relativeQuaternionAngle } from "./relativeQuaternionAngle";

/**
 * A separate first normalization followed by the same relative-angle reading.
 * Normalize a first, then read the same angle; b is read only afterward.
 */
export function readQuaternionAngleAfterNormalization(
  a: IAutoMovieQuaternion,
  b: IAutoMovieQuaternion,
): number {
  return readNormalizedQuaternion(a, normalizedFirst, b);
}

/**
 * Transfer the completed first normalization into the original inverse
 * boundary.
 */
function normalizedFirst(
  x: number,
  y: number,
  z: number,
  w: number,
  _raw: IAutoMovieQuaternion,
  b: IAutoMovieQuaternion,
): number {
  return readNormalizedQuaternionScalars(
    -x,
    -y,
    -z,
    w,
    relativeQuaternionAngle,
    b,
  );
}
