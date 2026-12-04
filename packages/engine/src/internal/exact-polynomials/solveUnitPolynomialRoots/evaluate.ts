import { type IMotionKeyFraction } from "../motionKeyFraction";

export function evaluate(p: readonly bigint[], x: IMotionKeyFraction): bigint {
  let value: bigint = p.at(-1)!;
  let denominator: bigint = 1n;
  for (let i: number = p.length - 2; i >= 0; --i) {
    denominator *= x.denominator;
    value = value * x.numerator + p[i]! * denominator;
  }
  return value;
}
