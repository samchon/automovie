import type { IAutoMovieQuaternion } from "@automovie/interface";

import { readNormalizedQuaternionScalars } from "./readNormalizedQuaternionScalars";
import { relativeQuaternionAngle } from "./relativeQuaternionAngle";

/**
 * Transfer the completed first normalization into the original inverse
 * boundary.
 */
export function readNormalizedInverseAngle(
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
