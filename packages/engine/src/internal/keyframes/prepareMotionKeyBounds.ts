import type { IAutoMovieVector3 } from "@automovie/interface";

import { type IMotionKeyFraction, roundMotionKeyFraction, minMotionKeyFraction, maxMotionKeyFraction, MOTION_KEY_ZERO, addMotionKeyFractions, multiplyMotionKeyFractions, sqrtMotionKeyFraction, toMotionKeyFraction, compareMotionKeyFractions, scaleMotionKeyFraction } from "../exact-polynomials/motionKeyFraction";
import type { AutoMovieEngineMotionKeyCurve as Curve } from "../../motion/AutoMovieEngineMotionKeyCurve";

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
    !Number.isFinite(speedBound) ||
    hulls.some(
      ({ range }: IMotionKeyHull): boolean =>
        !Number.isFinite(range.low) || !Number.isFinite(range.high),
    )
  )
    return undefined;
  return { hulls, speedBound };
}

export interface IMotionKeyHull {
  readonly range: Curve.IRange;
  readonly controls: readonly IMotionKeyFraction[];
}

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

export function motionKeyBox(hulls: readonly IMotionKeyHull[]): Curve.IBox {
  function corner(side: keyof Curve.IRange): Readonly<IAutoMovieVector3> {
    return Object.freeze({
      x: hulls[0]!.range[side],
      y: hulls[1]!.range[side],
      z: hulls[2]!.range[side],
    });
  }
  return Object.freeze({ low: corner("low"), high: corner("high") });
}
