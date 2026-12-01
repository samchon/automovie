import type {
  IAutoMovieRootSearchEvaluation,
  IAutoMovieRootSearchSuccess,
} from "@automovie/interface";

/*
 * A root of a function between two arguments where it takes opposite signs,
 * by the Illinois false position method of `bracketedRoot`, for a function that
 * may have no reading at an argument: it stops at the first null reading with
 * an `evaluation` refusal naming that argument. The bracket's same-sign ends
 * and a nonpositive tolerance remain caller errors and throw, as in
 * `bracketedRoot`.
 */
export function bracketedRootSearchMath(
  f: (x: number) => number | null,
  low: number,
  high: number,
  tolerance: number,
  limit: number = 64,
): IAutoMovieRootSearchSuccess | IAutoMovieRootSearchEvaluation {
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
