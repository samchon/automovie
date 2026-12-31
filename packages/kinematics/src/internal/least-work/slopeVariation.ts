import { BOUND_ROUNDING } from "../staged-motion/BOUND_ROUNDING";

/**
 * Bound the rates of a value that is linear in a number between some corners.
 *
 * On one line every rate is the slope times that of the number. Across a corner the first rate jumps, so
 * only that one has a bound.
 *
 * @param slopes The slope of every line that the number meets over the part.
 * @param size Greatest size of the value over it.
 * @param rates Greatest size of the number and of its first to fourth rate.
 */
export function slopeVariation(
  slopes: readonly number[],
  size: number,
  rates: Float64Array,
): Float64Array {
  let steepest: number = 0;
  let [flattest, greatest]: [number, number] = [Infinity, -Infinity];
  for (const slope of slopes) {
    steepest = Math.max(steepest, Math.abs(slope));
    flattest = Math.min(flattest, slope);
    greatest = Math.max(greatest, slope);
  }
  // Rows on one line have slopes that differ by their rounding.
  const bends: boolean = greatest - flattest > BOUND_ROUNDING * steepest;
  return rates.map((rate: number, order: number): number => {
    if (order === 0) return size;
    if (steepest === 0 || rates[1] === 0) return 0;
    return bends && order > 1 ? Infinity : steepest * rate;
  });
}
