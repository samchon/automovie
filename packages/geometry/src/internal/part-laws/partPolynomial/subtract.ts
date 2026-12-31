import { MOTION_KEY_ZERO, subtractMotionKeyFractions } from "../../exact-polynomials/motionKeyFraction";
import type { Polynomial } from "./Polynomial";

export function subtract(a: Polynomial, b: Polynomial): Polynomial {
  return Array.from({ length: Math.max(a.length, b.length) }, (_, i) =>
    subtractMotionKeyFractions(a[i] ?? MOTION_KEY_ZERO, b[i] ?? MOTION_KEY_ZERO));
}
