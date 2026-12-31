import {
  type IAutoMovieBernsteinCurvePiece64,
  type IAutoMovieEvaluateBernstein64,
} from "@automovie/interface";

import { assertBernstein64 } from "./assertBernstein64";
import { evaluateAdmittedBernstein64 } from "./evaluateAdmittedBernstein64";

/**
 * Evaluate a Bernstein piece and its local derivative at `t` in `[0, 1]`.
 *
 * Position is in millimetres, the derivative per unit `t`. A hybrid piece uses
 * its own polynomial degree along its axis. Throws for invalid coefficients or
 * domain, an inconsistent cache or unrepresentable results.
 */
export function evaluateBernstein64(
  piece: IAutoMovieBernsteinCurvePiece64,
  t: number,
): IAutoMovieEvaluateBernstein64.IResult {
  if (t < 0 || t > 1)
    throw new Error("Invalid Bernstein degree or local parameter");
  assertBernstein64(piece);
  return evaluateAdmittedBernstein64(piece, t);
}
