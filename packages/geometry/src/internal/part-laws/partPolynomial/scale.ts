import { multiplyMotionKeyFractions, toMotionKeyFraction } from "../../exact-polynomials/motionKeyFraction";
import type { Polynomial } from "./Polynomial";

export function scale(a: Polynomial, b: number): Polynomial {
  const value = toMotionKeyFraction(b);
  return a.map((entry) => multiplyMotionKeyFractions(entry, value));
}
