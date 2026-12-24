import type { ICurveTerm } from "./ICurveTerm";

/**
 * Let a speed run out: rate 1 at the begin, rest at the end, and no acceleration at
 * either. It goes on by half of what the speed alone would do in that time, and the
 * greatest loss of speed is twice the mean one.
 */
export function placeRunOut(
  begin: number,
  seconds: number,
  sizes: Float64Array,
): ICurveTerm {
  const [half, bend] = [seconds / 2, 2 / (3 * seconds * seconds)];
  return {
    times: Float64Array.of(begin, begin + half, begin + seconds),
    coefficients: Float64Array.of(
      0,
      1,
      0,
      -bend,
      seconds / 2 - bend * half * half * half,
      3 * bend * half * half,
      -3 * bend * half,
      bend,
    ),
    sizes,
  };
}
