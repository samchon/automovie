import type { IAutoMovieHumanTrunkSolve } from "@automovie/interface";

import { HUMAN_TRUNK_SOLVE_STEPS } from "./HUMAN_TRUNK_SOLVE_STEPS";

/**
 * The root of a monotone function over an interval.
 *
 * The function is called once more at the result, last, so a function that
 * stores its argument (a landmark the construction reads back) is left
 * holding the solution.
 *
 * @param lo Lower end of the interval.
 * @param hi Upper end of the interval.
 * @param f Function whose root is wanted, in the unit of its argument's path.
 * @param sign 1 when the function rises over the interval, -1 when it falls.
 * @returns The argument at which the function crosses zero, or an end of the interval when it does not.
 */
export function humanTrunkSolveBisect(
  lo: number,
  hi: number,
  f: IAutoMovieHumanTrunkSolve.BisectF,
  sign: 1 | -1,
): number {
  let a: number = lo;
  let b: number = hi;

  for (let k: number = 0; k < HUMAN_TRUNK_SOLVE_STEPS; k++) {
    const m: number = (a + b) / 2;

    // The root lies above the middle while the signed reading is still below zero.
    if (sign * f(m) < 0) a = m;
    else b = m;
  }
  const x: number = (a + b) / 2;
  f(x);
  return x;
}
