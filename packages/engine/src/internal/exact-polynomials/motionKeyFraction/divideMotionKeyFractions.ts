import type { IMotionKeyFraction } from "./IMotionKeyFraction";
import { makeMotionKeyFraction } from "./makeMotionKeyFraction";
import { multiplyMotionKeyFractions } from "./multiplyMotionKeyFractions";

export function divideMotionKeyFractions(
  a: IMotionKeyFraction,
  b: IMotionKeyFraction,
): IMotionKeyFraction {
  if (b.numerator === 0n) return makeMotionKeyFraction(a.numerator, 0n);
  return multiplyMotionKeyFractions(
    a,
    b.numerator > 0n
      ? { numerator: b.denominator, denominator: b.numerator }
      : { numerator: -b.denominator, denominator: -b.numerator },
  );
}
