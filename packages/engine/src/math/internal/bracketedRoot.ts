import type { IAutoMovieRootSearch } from "@automovie/interface";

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
  // A total function cannot report an evaluation failure.
  if (!found.success) throw new Error("A bracketed root lost its reading");
  return found.value;
}

/*
 * The same root search for a function that may have no reading at an
 * argument: it stops at the first null reading with an `evaluation` refusal
 * naming that argument. The bracket's same-sign ends and a nonpositive
 * tolerance remain caller errors and throw, as in `bracketedRoot`.
 */
export function bracketedRootSearch(
  f: (x: number) => number | null,
  low: number,
  high: number,
  tolerance: number,
  limit: number = 64,
): IAutoMovieRootSearch.ISuccess | IAutoMovieRootSearch.IEvaluation {
  if (tolerance <= 0)
    throw new Error("A bracketed root needs a positive tolerance");
  let a: number = low;
  let b: number = high;
  const ra: number | null = f(a);
  if (ra === null) return { success: false, type: "evaluation", at: a };
  const rb: number | null = f(b);
  if (rb === null) return { success: false, type: "evaluation", at: b };
  let fa: number = ra;
  let fb: number = rb;
  if (fa === 0) return { success: true, value: a };
  if (fb === 0) return { success: true, value: b };
  if (fa > 0 === fb > 0)
    throw new Error("A bracketed root needs opposite signs at its ends");
  let x: number = Math.abs(fa) < Math.abs(fb) ? a : b;
  let kept: -1 | 0 | 1 = 0;
  for (let k: number = 0; k < limit && Math.abs(b - a) > tolerance; k++) {
    x = (a * fb - b * fa) / (fb - fa);
    const fx: number | null = f(x);
    if (fx === null) return { success: false, type: "evaluation", at: x };
    if (fx === 0) return { success: true, value: x };
    if (fx > 0 === fb > 0) {
      b = x;
      fb = fx;
      if (kept === -1) fa /= 2;
      kept = -1;
    } else {
      a = x;
      fa = fx;
      if (kept === 1) fb /= 2;
      kept = 1;
    }
  }
  return { success: true, value: x };
}
