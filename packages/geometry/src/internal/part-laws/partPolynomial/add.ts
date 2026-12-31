import { MOTION_KEY_ZERO, addMotionKeyFractions } from "../../exact-polynomials/motionKeyFraction";
import type { Polynomial } from "./Polynomial";

export function add(a: Polynomial, b: Polynomial): Polynomial {
  return Array.from({ length: Math.max(a.length, b.length) }, (_, i) =>
    addMotionKeyFractions(a[i] ?? MOTION_KEY_ZERO, b[i] ?? MOTION_KEY_ZERO));
}
