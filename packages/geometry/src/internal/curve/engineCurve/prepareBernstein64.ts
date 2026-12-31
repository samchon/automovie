import type {
  IAutoMovieBernsteinCurvePiece64,
  IAutoMovieEvaluateBernstein64,
} from "@automovie/interface";

import { copyPlainContent } from "../../plain-content/copyPlainContent";
import { assertBernstein64 } from "./assertBernstein64";
import { evaluateAdmittedBernstein64 } from "./evaluateAdmittedBernstein64";

/** Admit a private copy once for all local point and derivative queries. */
export function prepareBernstein64(
  piece: IAutoMovieBernsteinCurvePiece64,
): (t: number) => IAutoMovieEvaluateBernstein64.IResult {
  const snapshot: IAutoMovieBernsteinCurvePiece64 = copyPlainContent(piece);
  assertBernstein64(snapshot);
  return (t: number): IAutoMovieEvaluateBernstein64.IResult => {
    if (t < 0 || t > 1)
      throw new Error("Invalid Bernstein degree or local parameter");
    return evaluateAdmittedBernstein64(snapshot, t);
  };
}
