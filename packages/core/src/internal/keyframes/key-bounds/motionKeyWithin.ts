import type {
  AutoMovieCoreMotionKeyCurve as Curve,
} from "../../../motion/interpolation/AutoMovieCoreMotionKeyCurve";
import {
  addMotionKeyFractions,
  compareMotionKeyFractions,
  scaleMotionKeyFraction,
  toMotionKeyFraction,
  type IMotionKeyFraction,
} from "../../exact-polynomials/motionKeyFraction";
import type { IMotionKeyHull } from "./IMotionKeyHull";

/** Compare the original hull, then both halves of one exact de Casteljau split. */
export function motionKeyWithin(
  values: readonly number[],
  hulls: readonly IMotionKeyHull[],
  range: Curve.IRange,
): Curve.IWithin {
  const { low, high }: Curve.IRange = range;
  if (!(low <= high))
    return { within: false, segments: hulls.map((): boolean => false) };
  const lower: IMotionKeyFraction | undefined =
    low === -Infinity ? undefined : toMotionKeyFraction(low);
  const upper: IMotionKeyFraction | undefined =
    high === Infinity ? undefined : toMotionKeyFraction(high);
  function inside(value: IMotionKeyFraction): boolean {
    return (
      (lower === undefined || compareMotionKeyFractions(lower, value) <= 0) &&
      (upper === undefined || compareMotionKeyFractions(value, upper) <= 0)
    );
  }
  const segments: boolean[] = hulls.map((hull: IMotionKeyHull): boolean => {
    if (hull.range.low >= low && hull.range.high <= high) return true;
    if (low === Infinity || high === -Infinity) return false;
    let row: readonly IMotionKeyFraction[] = hull.controls;
    while (row.length > 0) {
      if (!inside(row[0]!) || !inside(row.at(-1)!)) return false;
      row = row
        .slice(1)
        .map(
          (next: IMotionKeyFraction, index: number): IMotionKeyFraction =>
            scaleMotionKeyFraction(addMotionKeyFractions(row[index]!, next), 1n, 2n),
        );
    }
    return true;
  });
  return {
    within:
      values.every((value: number): boolean => value >= low && value <= high) &&
      segments.every((segment: boolean): boolean => segment),
    segments,
  };
}
