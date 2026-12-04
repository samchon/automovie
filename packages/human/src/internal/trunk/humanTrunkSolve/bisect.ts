import type { IAutoMovieHumanTrunkSolve } from "@automovie/interface";

import { STEPS } from "./STEPS";

export function bisect(
  lo: number,
  hi: number,
  f: IAutoMovieHumanTrunkSolve.BisectF,
  sign: 1 | -1,
): number {
  let a: number = lo;
  let b: number = hi;

  for (let k: number = 0; k < STEPS; k++) {
    const m: number = (a + b) / 2;

    // The root lies above the middle while the signed reading is still below zero.
    if (sign * f(m) < 0) a = m;
    else b = m;
  }
  const x: number = (a + b) / 2;
  f(x);
  return x;
}
