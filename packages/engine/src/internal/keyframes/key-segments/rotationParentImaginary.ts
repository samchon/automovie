import {
  addMotionKeyFractions,
  multiplyMotionKeyFractions,
  subtractMotionKeyFractions,
  type IMotionKeyFraction,
} from "../../exact-polynomials/motionKeyFraction";

/** The exact `Im(right · conj(left))`, along the turn axis in the parent frame. */
export function rotationParentImaginary(
  left: readonly IMotionKeyFraction[],
  right: readonly IMotionKeyFraction[],
): readonly IMotionKeyFraction[] {
  function component(i: number, j: number, k: number): IMotionKeyFraction {
    return addMotionKeyFractions(
      subtractMotionKeyFractions(
        multiplyMotionKeyFractions(left[3]!, right[i]!),
        multiplyMotionKeyFractions(right[3]!, left[i]!),
      ),
      subtractMotionKeyFractions(
        multiplyMotionKeyFractions(left[j]!, right[k]!),
        multiplyMotionKeyFractions(left[k]!, right[j]!),
      ),
    );
  }
  return [component(0, 1, 2), component(1, 2, 0), component(2, 0, 1)];
}
