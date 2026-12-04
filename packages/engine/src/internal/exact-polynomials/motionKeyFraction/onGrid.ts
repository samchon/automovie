import type { IMotionKeyFraction } from "./IMotionKeyFraction";

export function onGrid(a: IMotionKeyFraction, power: number): IMotionKeyFraction {
  return power < 0
    ? { numerator: a.numerator << BigInt(-power), denominator: a.denominator }
    : { numerator: a.numerator, denominator: a.denominator << BigInt(power) };
}
