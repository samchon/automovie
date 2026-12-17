import {
  MOTION_KEY_ZERO,
  addMotionKeyFractions,
  multiplyMotionKeyFractions,
  type IMotionKeyFraction,
} from "../../exact-polynomials/motionKeyFraction";

/** Sum the exact component products of two equally long fraction vectors. */
export function dotMotionKeyFractions(
  a: readonly IMotionKeyFraction[],
  b: readonly IMotionKeyFraction[],
): IMotionKeyFraction {
  return a.reduce(
    (
      sum: IMotionKeyFraction,
      value: IMotionKeyFraction,
      i: number,
    ): IMotionKeyFraction =>
      addMotionKeyFractions(sum, multiplyMotionKeyFractions(value, b[i]!)),
    MOTION_KEY_ZERO,
  );
}
