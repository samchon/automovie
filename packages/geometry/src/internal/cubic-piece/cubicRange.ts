import type { ICubicRange } from "./ICubicRange";
import { writeInteriorQuadraticRoots } from "./writeInteriorQuadraticRoots";

// All caller reads precede the solve. Only the returned prefix is read,
// with no caller code between writing the roots and evaluating the turns.
const ROOTS = new Float64Array(2);

/**
 * The range of a cubic or of one of its derivatives over `[from, to]`, read at the
 * ends and at the places where it turns back, without samples.
 *
 * The answer is exact but for the rounding of these evaluations. A proof adds its own
 * allowance for that.
 *
 * @param order 0 for the value, 1 for the rate, 2 for the acceleration.
 */
export function cubicRange(
  coefficients: Float64Array,
  offset: number,
  from: number,
  to: number,
  order: 0 | 1 | 2 = 0,
): ICubicRange {
  const c1: number = coefficients[offset + 1]!;
  const c2: number = coefficients[offset + 2]!;
  const c3: number = coefficients[offset + 3]!;
  let d0: number;
  let d1: number;
  let d2: number;
  let d3: number;
  if (order === 0) {
    d0 = coefficients[offset]!;
    d1 = c1;
    d2 = c2;
    d3 = c3;
  } else if (order === 1) {
    d0 = c1;
    d1 = 2 * c2;
    d2 = 3 * c3;
    d3 = 0;
  } else {
    d0 = 2 * c2;
    d1 = 6 * c3;
    d2 = 0;
    d3 = 0;
  }

  const fromVal: number = ((d3 * from + d2) * from + d1) * from + d0;
  let least: number = fromVal;
  let leastAt: number = from;
  let greatest: number = fromVal;
  let greatestAt: number = from;

  const length: number = to - from;
  if (length > 0 && order < 2) {
    // An overflowing span can turn zero products into NaN. On a tie keep the first signed zero.
    if (
      d3 === 0 &&
      d2 === 0 &&
      d1 === 0 &&
      length < Infinity &&
      typeof from === "number" &&
      typeof to === "number" &&
      typeof d0 === "number"
    )
      return { least, leastAt, greatest, greatestAt };
    const a = 3 * d3 * length * length;
    const b = (2 * d2 + 6 * d3 * from) * length;
    const c = (3 * d3 * from + 2 * d2) * from + d1;
    // A rate has a linear derivative. A stationary start factors out
    // the excluded root zero. Both leave at most one interior turn,
    // using the same divisions as writeQuadraticRoots without a buffer.
    let roots: Float64Array | undefined;
    let single = 0;
    let count: 0 | 1 | 2;
    if (a === 0 || c === 0) {
      if (b !== 0) single = a === 0 ? -c / b : -b / a;
      count = single > 0 && single < 1 ? 1 : 0;
    } else if (
      ((a > 0 && b >= 0 && c > 0) || (a < 0 && b <= 0 && c < 0)) &&
      Math.max(Math.abs(a), Math.abs(b), Math.abs(c)) < Infinity
    ) {
      // On the open unit interval every nonzero derivative term has
      // the same sign. Comparing signs avoids underflow in a product.
      count = 0;
    } else {
      roots = ROOTS;
      count = writeInteriorQuadraticRoots(a, b, c, roots);
    }
    for (let i: number = 0; i < count; ++i) {
      const u: number = from + (roots ? roots[i]! : single) * length;
      const value: number = ((d3 * u + d2) * u + d1) * u + d0;
      if (value < least) {
        least = value;
        leastAt = u;
      }
      if (value > greatest) {
        greatest = value;
        greatestAt = u;
      }
    }
  }

  const toVal: number = ((d3 * to + d2) * to + d1) * to + d0;
  if (toVal < least) {
    least = toVal;
    leastAt = to;
  }
  if (toVal > greatest) {
    greatest = toVal;
    greatestAt = to;
  }
  return { least, leastAt, greatest, greatestAt };
}
