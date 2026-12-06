import { maxMotionKeyFraction, minMotionKeyFraction, MOTION_KEY_ONE, MOTION_KEY_ZERO } from "../exact-polynomials/motionKeyFraction";

import type { Scalar } from "./Scalar";

/** Clamp a line parameter to the closed segment. */
export function unit(value: Scalar): Scalar {
  return minMotionKeyFraction(MOTION_KEY_ONE, maxMotionKeyFraction(MOTION_KEY_ZERO, value));
}
