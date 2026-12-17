import {
  MOTION_KEY_ZERO,
  addMotionKeyFractions,
  multiplyMotionKeyFractions,
  subtractMotionKeyFractions,
  type IMotionKeyFraction,
} from "../../exact-polynomials/motionKeyFraction";

/** Multiply two polynomials' blend `a + (start + slope u)(b - a)` by coefficients. */
export function affineMotionKeyFractions(
  a: readonly IMotionKeyFraction[],
  b: readonly IMotionKeyFraction[],
  start: IMotionKeyFraction,
  slope: IMotionKeyFraction,
): IMotionKeyFraction[] {
  const length: number = Math.max(a.length, b.length);
  const values: IMotionKeyFraction[] = new Array<IMotionKeyFraction>(length + 1).fill(
    MOTION_KEY_ZERO,
  );
  for (let i: number = 0; i < length; ++i) {
    const left: IMotionKeyFraction = a[i] ?? MOTION_KEY_ZERO;
    const difference: IMotionKeyFraction = subtractMotionKeyFractions(
      b[i] ?? MOTION_KEY_ZERO,
      left,
    );
    values[i] =
      addMotionKeyFractions(values[i]!, addMotionKeyFractions(left, multiplyMotionKeyFractions(start, difference)));
    values[i + 1] = multiplyMotionKeyFractions(slope, difference);
  }
  return values;
}
