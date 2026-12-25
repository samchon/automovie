import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { ICurveKnot } from "./ICurveKnot";
import { knotCurve } from "./knotCurve";

/**
 * Let a rate run out to rest over some seconds, in two cubics.
 *
 * The change of the rate rises evenly up to half of the time and falls evenly behind it,
 * so it has no jump. Half of the way that the rate would go in that time is gone, and
 * the greatest change of the rate is twice the rate over the time.
 */
export function runOut(
  kind: IAutoMovieStagedCurve["kind"],
  { second, value, rate }: ICurveKnot,
  seconds: number,
): IAutoMovieStagedCurve {
  const after = (time: number, way: number, share: number): ICurveKnot => ({
    second: second + time * seconds,
    value: value.map(
      (from: number, c: number): number => from + way * seconds * rate[c]!,
    ),
    rate: rate.map((from: number): number => share * from),
  });
  return knotCurve(kind, [
    after(0, 0, 1),
    after(0.5, 5 / 12, 0.5),
    after(1, 0.5, 0),
  ]);
}
