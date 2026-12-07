import type { IAutoMovieHumanTrunkTapes } from "@automovie/interface";

import { HUMAN_TRUNK_TAPES_STEPS } from "./HUMAN_TRUNK_TAPES_STEPS";

/**
 * The half width at which a section's tape reads its input.
 *
 * @param tape The tape, mm.
 * @param girth The tape read at a trial half width.
 * @param guess A half width to start from, mm.
 */
export function humanTrunkTapesSolve(
  tape: number,
  girth: IAutoMovieHumanTrunkTapes.SolveGirth,
  guess: number,
): number {
  let low: number = 0.3 * guess;
  let high: number = 2.5 * guess;
  for (let k: number = 0; k < HUMAN_TRUNK_TAPES_STEPS; k++) {
    const mid: number = (low + high) / 2;
    if (girth(mid) < tape) low = mid;
    else high = mid;
  }
  return (low + high) / 2;
}
