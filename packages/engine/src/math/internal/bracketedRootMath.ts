import type { IAutoMovieRootSearch } from "@automovie/interface";

import { bracketedRootSearchMath } from "./bracketedRootSearchMath";

/*
 * A root of a continuous function between two arguments where it takes opposite
 * signs, by the Illinois variant of the false position method (Dowell and
 * Jarratt 1971).
 *
 * Each step evaluates the function where the chord through the bracket's two
 * ends crosses zero and keeps the half that still brackets the root. When the
 * same end is kept twice in a row its value is halved for the next chord, so
 * both ends close on the root and the order of convergence is about 1.44 on a
 * smooth function, against one bit a step for bisection. The root never leaves
 * the bracket, so the method needs no derivative and no guard.
 * Parameter f: The function.
 * Parameter low: One end of the bracket.
 * Parameter high: The other end.
 * Parameter tolerance: The bracket width at which the search stops, in the
 * argument's unit; positive.
 * Parameter limit: The most evaluations after the two ends'.
 * Returns: The last argument evaluated, within `tolerance` of a root unless the
 * limit ran out first; an end itself when the function is zero there.
 * Error when the two values share a sign or the tolerance is not positive.
 */
export function bracketedRootMath(
  f: (x: number) => number,
  low: number,
  high: number,
  tolerance: number,
  limit: number = 64,
): number {
  const found: IAutoMovieRootSearch = bracketedRootSearchMath(
    f,
    low,
    high,
    tolerance,
    limit,
  );
  // A total function cannot report an evaluation failure.
  if (!found.success) throw new Error("A bracketed root lost its reading");
  return found.value;
}
