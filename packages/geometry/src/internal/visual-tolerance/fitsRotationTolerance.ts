import type { IAutoMovieQuaternion } from "@automovie/interface";

import { DEG2RAD } from "../rotation/quaternion/DEG2RAD";
import { VISUAL_APPROXIMATION_POLICY } from "./VISUAL_APPROXIMATION_POLICY";
import { measureRotationError } from "./measureRotationError";

/**
 * Whether the shortest turn between two orientations stays within a limit in
 * degrees, inclusive. A limit outside the shared policy admits nothing and
 * measures nothing.
 */
export function fitsRotationTolerance(
  actual: IAutoMovieQuaternion,
  expected: IAutoMovieQuaternion,
  maxDegrees: number,
): boolean {
  if (
    maxDegrees < 0 ||
    maxDegrees > VISUAL_APPROXIMATION_POLICY.maxRotationDegrees
  )
    return false;
  return measureRotationError(actual, expected) <= maxDegrees * DEG2RAD;
}
