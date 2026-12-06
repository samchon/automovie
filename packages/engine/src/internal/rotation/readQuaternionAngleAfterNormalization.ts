import type { IAutoMovieQuaternion } from "@automovie/interface";

import { readNormalizedQuaternion } from "./readNormalizedQuaternion";
import { readNormalizedInverseAngle } from "./readNormalizedInverseAngle";

/**
 * A separate first normalization followed by the same relative-angle reading.
 * Normalize a first, then read the same angle; b is read only afterward.
 */
export function readQuaternionAngleAfterNormalization(
  a: IAutoMovieQuaternion,
  b: IAutoMovieQuaternion,
): number {
  return readNormalizedQuaternion(a, readNormalizedInverseAngle, b);
}
