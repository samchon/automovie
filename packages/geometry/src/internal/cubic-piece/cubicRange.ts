import type { ICubicRange } from "./ICubicRange";
import { cubicTurns } from "./cubicTurns";
import { cubicValue } from "./cubicValue";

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
  const curve: Float64Array =
    order === 0
      ? Float64Array.of(coefficients[offset]!, c1, c2, c3)
      : order === 1
        ? Float64Array.of(c1, 2 * c2, 3 * c3, 0)
        : Float64Array.of(2 * c2, 6 * c3, 0, 0);
  let least: number = Infinity;
  let leastAt: number = from;
  let greatest: number = -Infinity;
  let greatestAt: number = from;
  for (const u of [from, ...cubicTurns(curve, 0, from, to), to]) {
    const value: number = cubicValue(curve, 0, u);
    if (value < least) {
      least = value;
      leastAt = u;
    }
    if (value > greatest) {
      greatest = value;
      greatestAt = u;
    }
  }
  return { least, leastAt, greatest, greatestAt };
}
