import type { IAutoMovieHumanTrunkTapes } from "@automovie/interface";

import { STEPS } from "./STEPS";

export function solve(
  tape: number,
  girth: IAutoMovieHumanTrunkTapes.SolveGirth,
  guess: number,
): number {
  let low: number = 0.3 * guess;
  let high: number = 2.5 * guess;
  for (let k: number = 0; k < STEPS; k++) {
    const mid: number = (low + high) / 2;
    if (girth(mid) < tape) low = mid;
    else high = mid;
  }
  return (low + high) / 2;
}
