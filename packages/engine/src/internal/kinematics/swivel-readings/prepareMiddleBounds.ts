import type { IAutoMovieSwivelArcs } from "@automovie/interface";

import { DEG2RAD } from "../../rotation/quaternion";
import { scaledSinusoid } from "../../swivel-arcs/scaledSinusoid";

/**
 * Prepare the sinusoids positive past a middle angle's interval ends.
 *
 * The interval is rest-relative, and the sinusoids are read by the angle's
 * sine.
 */
export function prepareMiddleBounds(
  lo: number,
  hi: number,
  alternate: boolean,
): (
  sine: IAutoMovieSwivelArcs.ISinusoid,
) => IAutoMovieSwivelArcs.ISinusoid[] {
  // The middle angle is asin(s), or in the alternate chart 180 - asin(s),
  // which lies in [lo, hi] exactly where asin(s) lies in [180 - hi, 180 - lo].
  const [from, to] = alternate ? [180 - hi, 180 - lo] : [lo, hi];
  const first: number = Math.ceil((-90 - to) / 360);
  const last: number = Math.floor((90 - from) / 360);
  if (last < first)
    return (): IAutoMovieSwivelArcs.ISinusoid[] => [{ a: 1, b: 0, c: 0 }];
  if (last > first) return (): [] => [];
  const p: number = Math.max(from + 360 * first, -90);
  const q: number = Math.min(to + 360 * first, 90);
  const upper: number = Math.sin(q * DEG2RAD);
  const lower: number = Math.sin(p * DEG2RAD);
  return (
    sine: IAutoMovieSwivelArcs.ISinusoid,
  ): IAutoMovieSwivelArcs.ISinusoid[] => [
    ...(q < 90 ? [{ ...sine, a: sine.a - upper }] : []),
    ...(p > -90
      ? [scaledSinusoid({ ...sine, a: sine.a - lower }, -1)]
      : []),
  ];
}
