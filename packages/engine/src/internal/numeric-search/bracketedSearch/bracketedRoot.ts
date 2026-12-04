import { bracketedRootSearch } from "./bracketedRootSearch";
import { type IAutoMovieRootSearch } from "@automovie/interface";

/**
 * A root of a continuous function between two arguments where it takes
 * opposite signs, by the Illinois variant of the false position method
 * (Dowell and Jarratt 1971).
 *
 * Each step evaluates the function where the chord through the bracket's two
 * ends crosses zero and keeps the half that still brackets the root. When the
 * same end is kept twice in a row its value is halved for the next chord, so
 * both ends close on the root and the order of convergence is about 1.44 on a
 * smooth function, against one bit a step for bisection. The root never
 * leaves the bracket, so the method needs no derivative. A chord that
 * rounds to an endpoint gets one half-tolerance inward probe before
 * bisection. The search still requires a sign-changing bracket.
 *
 * @param f The function.
 * @param low One end of the bracket.
 * @param high The other end.
 * @param tolerance The bracket width at which the search stops, in the
 *   argument's unit; positive.
 * @param limit The most evaluations after the two ends'.
 * @returns The last argument evaluated within `tolerance` of a root, or
 *   the endpoint itself when the function is zero there.
 * @throws If the ends share a sign, the tolerance is not positive, or the
 *   search cannot contract the bracket to the requested width.
 */
export function bracketedRoot(
  f: (x: number) => number,
  low: number,
  high: number,
  tolerance: number,
  limit: number = 64,
): number {
  const found: IAutoMovieRootSearch = bracketedRootSearch(
    f,
    low,
    high,
    tolerance,
    limit,
  );
  if (!found.success)
    throw new Error(
      found.type === "limit"
        ? "A bracketed root did not reach its requested width"
        : "A bracketed root lost its reading",
    );
  return found.value;
}
