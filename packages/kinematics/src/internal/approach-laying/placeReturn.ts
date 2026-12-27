import type { ICurveTerm } from "./ICurveTerm";

/**
 * Let a speed come up and run out again round a second without a way of its own: rate 1 and value 0 there, rest and
 * value 0 at both ends.
 *
 * One cubic does it on each side, so the integral of the squared acceleration is the least that the time allows. Its
 * greatest acceleration, at the second itself, is {@link placeReturn.HARDEST} times the speed over the seconds of a side,
 * and it goes out by {@link placeReturn.FARTHEST} of what the speed alone would do in them. No other movement has to
 * bring it back.
 *
 * @param before Seconds in which the speed comes up, or 0 where it is there at the begin.
 * @param after Seconds in which it runs out.
 */
export function placeReturn(
  second: number,
  before: number,
  after: number,
  sizes: Float64Array,
): ICurveTerm {
  const out: readonly number[] = [0, 1, -2 / after, 1 / (after * after)];
  return before === 0
    ? {
        times: Float64Array.of(second, second + after),
        coefficients: Float64Array.from(out),
        sizes,
      }
    : {
        times: Float64Array.of(second - before, second, second + after),
        coefficients: Float64Array.of(
          0,
          0,
          -1 / before,
          1 / (before * before),
          ...out,
        ),
        sizes,
      };
}
export namespace placeReturn {
  /** Greatest value of `u (1 - u)²`, at a third. */
  export const FARTHEST: number = 4 / 27;

  /** Greatest second derivative of the same, at 0. */
  export const HARDEST: number = 4;
}
