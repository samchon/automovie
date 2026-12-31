import { cubicRest } from "./cubicRest";

/**
 * Bound the error of a cubic between two seconds at which it and its rate were compared with a movement.
 *
 * There the error is a cubic through both misses and their rates, and a rest that the fourth rate bounds. The
 * two misses are mixed by shares that sum to 1, and a rate adds at most 4/27 of itself over the span.
 *
 * @param misses How far the value is off at both seconds, as a length.
 * @param drifts How far the rate is off at both.
 * @param fourth Greatest fourth rate of the movement between them, beside that of the cubic, which has none.
 */
export function boundGap(
  misses: readonly [number, number],
  drifts: readonly [number, number],
  fourth: number,
  span: number,
): number {
  return Math.max(misses[0], misses[1]) +
    ((4 / 27) * span * (drifts[0] + drifts[1]) + cubicRest(fourth, span));
}
