import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { SHORTER } from "./SHORTER";
import { curveStretch } from "./curveStretch";
import { curveVariation } from "./curveVariation";

/**
 * Bound the one piece of a curve in which a part lies, whose ends were carried over from another clock.
 *
 * Such an end can pass a knot by the rounding of that clock, so the piece is the one of the middle.
 * The curve plays once.
 */
export function pieceVariation(
  curve: IAutoMovieStagedCurve,
  from: number,
  to: number,
): Float64Array {
  const middle: number = from + (to - from) / 2;
  let [start, end]: [number, number] = [from, to];
  for (const second of curve.times)
    if (second <= middle) start = Math.max(start, second);
    else end = Math.min(end, second);
  const stretch = curveStretch(curve, { start, end });
  return stretch === null ? SHORTER : curveVariation(stretch);
}
