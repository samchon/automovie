import {
  MOTION_KEY_ZERO,
  addMotionKeyFractions,
  maxMotionKeyFraction,
  minMotionKeyFraction,
  multiplyMotionKeyFractions,
  roundMotionKeyFraction,
  sqrtMotionKeyFraction,
  type IMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import type { IMotionKeyHull } from "./key-bounds/IMotionKeyHull";

/** Enclose the exact Bernstein position controls and derivative controls. */
export function prepareMotionKeyBounds(
  position: readonly (readonly IMotionKeyFraction[])[],
  rates: readonly (readonly IMotionKeyFraction[])[],
):
  | {
      readonly hulls: readonly IMotionKeyHull[];
      readonly speedBound: number;
    }
  | undefined {
  const hulls: IMotionKeyHull[] = position.map(
    (controls: readonly IMotionKeyFraction[]): IMotionKeyHull => {
      let lowControl: IMotionKeyFraction = controls[0]!;
      let highControl: IMotionKeyFraction = lowControl;
      for (let j: number = 1; j < controls.length; ++j) {
        const control: IMotionKeyFraction = controls[j]!;
        if (control !== lowControl)
          lowControl = minMotionKeyFraction(lowControl, control);
        if (control !== highControl)
          highControl = maxMotionKeyFraction(highControl, control);
      }
      return {
        range: Object.freeze({
          low: roundMotionKeyFraction(lowControl, -1),
          high: roundMotionKeyFraction(highControl, 1),
        }),
        controls,
      };
    },
  );
  let maximum: IMotionKeyFraction = MOTION_KEY_ZERO;
  const rateCount: number = rates[0]!.length;
  for (let i: number = 0; i < rateCount; ++i) {
    let sum: IMotionKeyFraction = MOTION_KEY_ZERO;
    for (const axis of rates) {
      const rate: IMotionKeyFraction = axis[i]!;
      if (rate.numerator === 0n) continue;
      sum = addMotionKeyFractions(sum, multiplyMotionKeyFractions(rate, rate));
    }
    if (sum.numerator !== 0n) maximum = maxMotionKeyFraction(maximum, sum);
  }
  const speedBound: number = sqrtMotionKeyFraction(maximum, 1);
  if (
    // Rounding the exact bounds can overflow binary64.
    speedBound === Infinity ||
    hulls.some(
      ({ range }: IMotionKeyHull): boolean =>
        Math.abs(range.low) === Infinity || Math.abs(range.high) === Infinity,
    )
  )
    return undefined;
  return { hulls, speedBound };
}

export type { IMotionKeyHull } from "./key-bounds/IMotionKeyHull";
export { motionKeyBox } from "./key-bounds/motionKeyBox";
export { motionKeyWithin } from "./key-bounds/motionKeyWithin";
