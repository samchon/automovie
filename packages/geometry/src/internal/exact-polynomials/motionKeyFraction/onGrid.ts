import type { IMotionKeyFraction } from "./IMotionKeyFraction";

/** Divide a fraction by 2^`power` without reducing it. */
export function onGrid(
  a: IMotionKeyFraction,
  power: number,
): IMotionKeyFraction {
  return power < 0
    ? { numerator: a.numerator << BigInt(-power), denominator: a.denominator }
    : { numerator: a.numerator, denominator: a.denominator << BigInt(power) };
}
