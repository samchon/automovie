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
    (controls: readonly IMotionKeyFraction[]): IMotionKeyHull => ({
      range: Object.freeze({
        low: roundMotionKeyFraction(controls.reduce(minMotionKeyFraction), -1),
        high: roundMotionKeyFraction(controls.reduce(maxMotionKeyFraction), 1),
      }),
      controls,
    }),
  );
  let maximum: IMotionKeyFraction = MOTION_KEY_ZERO;
  for (let i: number = 0; i < rates[0]!.length; ++i) {
    let sum: IMotionKeyFraction = MOTION_KEY_ZERO;
    for (const axis of rates) sum = addMotionKeyFractions(sum, multiplyMotionKeyFractions(axis[i]!, axis[i]!));
    maximum = maxMotionKeyFraction(maximum, sum);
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
