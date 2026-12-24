import type { ISplineWeights } from "./ISplineWeights";
import { findSplineSpan } from "./findSplineSpan";

/**
 * Read the quadratic B-spline weights at a parameter inside the knots, and
 * their rates (de Boor, A Practical Guide to Splines, 2001, chapter IX).
 *
 * `n` knots carry `n - 3` controls. A single knot at an end lets the curve leave
 * zero there with no rate. Three equal knots give it a value of its own.
 *
 * In a span `[b, c]` with the knots `a` before and `d` after it, the outer
 * weights are `(c - t)^2 / ((c - a)(c - b))` and
 * `(t - b)^2 / ((d - b)(c - b))`, and the three add up to one.
 *
 * @param knots Knots that never decrease.
 * @param left Whether to read the span that ends at a knot, not the next one.
 */
export function readSplineWeights(
  knots: readonly number[],
  time: number,
  left: boolean,
): ISplineWeights {
  const span: number = findSplineSpan(knots, time, left);
  const b: number = knots[span]!, c: number = knots[span + 1]!;
  // Without a knot there, the weight that reads it belongs to no control.
  const a: number = knots[span - 1] ?? b, d: number = knots[span + 2] ?? c;
  const before: number = (c - time) / ((c - a) * (c - b));
  const after: number = (time - b) / ((d - b) * (c - b));
  const first: number = before * (c - time);
  const last: number = after * (time - b);
  return {
    first: span - 2,
    value: [first, 1 - first - last, last],
    rate: [-2 * before, 2 * (before - after), 2 * after],
  };
}
