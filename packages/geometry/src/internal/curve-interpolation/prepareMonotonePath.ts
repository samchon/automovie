import { cubicHermiteBasis } from "../interpolation/interpolation/cubicHermiteBasis";
import { writeMonotoneSlopes } from "../monotone-cubic/writeMonotoneSlopes";
import { locateSpan } from "../sorted-search/locateSpan";

/**
 * Prepare a vector-valued curve through increasing knots that never overshoots
 * them: the monotone cubic of Fritsch and Carlson (1980) in every component.
 *
 * The returned read fills a value and its rate. Before the first knot and after
 * the last the value holds and the rate is zero.
 *
 * @param knots The increasing knots, at least one.
 * @param values The components of each knot, one knot after another.
 * @param width The components of one knot.
 */
export function prepareMonotonePath(
  knots: ArrayLike<number>,
  values: Float64Array,
  width: number,
) {
  const count: number = knots.length;
  const slopes: Float64Array = new Float64Array(values.length);
  const column: Float64Array = new Float64Array(count);
  const rates: Float64Array = new Float64Array(count);
  for (let i: number = 0; i < width; ++i) {
    for (let k: number = 0; k < count; ++k) column[k] = values[k * width + i]!;
    writeMonotoneSlopes(knots, column, count, 0, rates);
    for (let k: number = 0; k < count; ++k) slopes[k * width + i] = rates[k]!;
  }
  const basis: [number, number, number, number] = [0, 0, 0, 0];
  return function read(
    at: number,
    value: Float64Array,
    rate: Float64Array,
  ): void {
    const last: number = count - 1;
    if (at <= knots[0]! || at >= knots[last]!) {
      const from: number = (at <= knots[0]! ? 0 : last) * width;
      for (let i: number = 0; i < width; ++i) value[i] = values[from + i]!;
      rate.fill(0);
      return;
    }
    const k: number = locateSpan(knots, at);
    const span: number = knots[k + 1]! - knots[k]!;
    const u: number = (at - knots[k]!) / span;
    const a: number = k * width, b: number = a + width;
    const [p, q, r, s] = cubicHermiteBasis(u, 0, basis);
    for (let i: number = 0; i < width; ++i)
      value[i] =
        p * values[a +
        i]! + q * span * slopes[a +
        i]! + r * values[b +
        i]! + s * span * slopes[b +
        i]!;
    const [dp, dq, dr, ds] = cubicHermiteBasis(u, 1, basis);
    for (let i: number = 0; i < width; ++i)
      rate[i] =
        (dp * values[a +
        i]! +
        dr * values[b +
        i]!) / span + dq * slopes[a +
        i]! + ds * slopes[b +
        i]!;
  };
}
