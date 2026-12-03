import type { IAutoMovieVector3 } from "@automovie/interface";

import { MotionKeyFraction as F } from "../../math/internal/MotionKeyFraction";
import type { AutoMovieEngineMotionKeyCurve as Curve } from "../AutoMovieEngineMotionKeyCurve";

/** Enclose the exact Bernstein position controls and derivative controls. */
export function prepareMotionKeyBounds(
  position: readonly (readonly F.IMotionKeyFraction[])[],
  rates: readonly (readonly F.IMotionKeyFraction[])[],
):
  | {
      readonly hulls: readonly prepareMotionKeyBounds.IMotionKeyHull[];
      readonly speedBound: number;
    }
  | undefined {
  const hulls: prepareMotionKeyBounds.IMotionKeyHull[] = position.map(
    (controls: readonly F.IMotionKeyFraction[]): prepareMotionKeyBounds.IMotionKeyHull => ({
      range: Object.freeze({
        low: F.round(controls.reduce(F.minimum), -1),
        high: F.round(controls.reduce(F.maximum), 1),
      }),
      controls,
    }),
  );
  let maximum: F.IMotionKeyFraction = F.zero;
  for (let i: number = 0; i < rates[0]!.length; ++i) {
    let sum: F.IMotionKeyFraction = F.zero;
    for (const axis of rates) sum = F.add(sum, F.multiply(axis[i]!, axis[i]!));
    maximum = F.maximum(maximum, sum);
  }
  const speedBound: number = F.sqrt(maximum, 1);
  if (
    !Number.isFinite(speedBound) ||
    hulls.some(
      ({ range }: prepareMotionKeyBounds.IMotionKeyHull): boolean =>
        !Number.isFinite(range.low) || !Number.isFinite(range.high),
    )
  )
    return undefined;
  return { hulls, speedBound };
}

export namespace prepareMotionKeyBounds {
  export interface IMotionKeyHull {
    readonly range: Curve.IRange;
    readonly controls: readonly F.IMotionKeyFraction[];
  }

  /** Compare the original hull, then both halves of one exact de Casteljau split. */
  export function motionKeyWithin(
    values: readonly number[],
    hulls: readonly prepareMotionKeyBounds.IMotionKeyHull[],
    range: Curve.IRange,
  ): Curve.IWithin {
    const { low, high }: Curve.IRange = range;
    if (!(low <= high))
      return { within: false, segments: hulls.map((): boolean => false) };
    const lower: F.IMotionKeyFraction | undefined =
      low === -Infinity ? undefined : F.from(low);
    const upper: F.IMotionKeyFraction | undefined =
      high === Infinity ? undefined : F.from(high);
    function inside(value: F.IMotionKeyFraction): boolean {
      return (
        (lower === undefined || F.compare(lower, value) <= 0) &&
        (upper === undefined || F.compare(value, upper) <= 0)
      );
    }
    const segments: boolean[] = hulls.map((hull: prepareMotionKeyBounds.IMotionKeyHull): boolean => {
      if (hull.range.low >= low && hull.range.high <= high) return true;
      if (low === Infinity || high === -Infinity) return false;
      let row: readonly F.IMotionKeyFraction[] = hull.controls;
      while (row.length > 0) {
        if (!inside(row[0]!) || !inside(row.at(-1)!)) return false;
        row = row
          .slice(1)
          .map(
            (next: F.IMotionKeyFraction, index: number): F.IMotionKeyFraction =>
              F.scale(F.add(row[index]!, next), 1n, 2n),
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

  export function motionKeyBox(hulls: readonly prepareMotionKeyBounds.IMotionKeyHull[]): Curve.IBox {
    function corner(side: keyof Curve.IRange): Readonly<IAutoMovieVector3> {
      return Object.freeze({
        x: hulls[0]!.range[side],
        y: hulls[1]!.range[side],
        z: hulls[2]!.range[side],
      });
    }
    return Object.freeze({ low: corner("low"), high: corner("high") });
  }
}
