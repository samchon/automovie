import type { IAutoMovieQuaternion } from "@automovie/interface";

import { readQuaternionAngleAfterNormalization } from "../readQuaternionAngleAfterNormalization";

/**
 * Measure the shortest angle after independently normalizing the first
 * quaternion.
 *
 * This performs the first normalization and then the angle calculation,
 * retaining their separate rounding and zero/nonfinite behavior.
 */
export function angleAfterNormalize(
  a: IAutoMovieQuaternion,
  b: IAutoMovieQuaternion,
): number {
  return readQuaternionAngleAfterNormalization(a, b);
}
