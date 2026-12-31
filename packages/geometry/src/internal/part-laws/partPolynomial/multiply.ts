import {
  type IMotionKeyFraction,
  MOTION_KEY_ZERO,
  addMotionKeyFractions,
  multiplyMotionKeyFractions,
} from "../../exact-polynomials/motionKeyFraction";
import type { Polynomial } from "./Polynomial";

export function multiply(a: Polynomial, b: Polynomial): Polynomial {
  const product = new Array<IMotionKeyFraction>(a.length + b.length - 1).fill(MOTION_KEY_ZERO);
  for (let i = 0; i < a.length; ++i) if (a[i]!.numerator)
    for (let j = 0; j < b.length; ++j) if (b[j]!.numerator)
      product[i + j] = addMotionKeyFractions(product[i + j]!, multiplyMotionKeyFractions(a[i]!, b[j]!));
  return product;
}
