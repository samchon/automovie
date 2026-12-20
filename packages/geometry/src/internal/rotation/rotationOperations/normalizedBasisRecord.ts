import type { IAutoMovieQuaternion } from "@automovie/interface";

import { normalize } from "../quaternion/normalize";

/**
 * Own and normalize the completed basis quaternion in glTF component order.
 */
export function normalizedBasisRecord(
  x: number,
  y: number,
  z: number,
  w: number,
): IAutoMovieQuaternion {
  return normalize({ x, y, z, w });
}
