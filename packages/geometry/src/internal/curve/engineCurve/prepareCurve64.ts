import type {
  IAutoMovieCurvePrimitive64,
  IAutoMovieEvaluateCurve64,
} from "@automovie/interface";

import { copyPlainContent } from "../../plain-content/copyPlainContent";
import { assertCurve64 } from "./assertCurve64";
import { evaluateCurvePhase64 } from "./evaluateCurvePhase64";

/** Admit one curve snapshot and index its phase ends in summation order. */
export function prepareCurve64(
  curve: IAutoMovieCurvePrimitive64,
): (parameter: number) => IAutoMovieEvaluateCurve64.IResult {
  const snapshot: IAutoMovieCurvePrimitive64 = copyPlainContent(curve);
  const ends: number[] = [];
  const total: number = assertCurve64(snapshot, undefined, ends);
  return (parameter: number): IAutoMovieEvaluateCurve64.IResult => {
    if (parameter < 0)
      throw new Error("A nonnegative curve parameter is required");
    if (snapshot.type === "analyticOval")
      return evaluateCurvePhase64(snapshot, parameter);
    if (parameter > total) throw new Error("Unresolved parameter partition");

    // Only the last interval includes its right endpoint.
    let index: number = 0;
    let last: number = ends.length - 1;
    while (index < last) {
      const middle: number = Math.floor((index + last) / 2);
      if (parameter < ends[middle]!) last = middle;
      else index = middle + 1;
    }
    const start: number = index === 0 ? 0 : ends[index - 1]!;
    const width: number = snapshot.phaseIntervals[index]!;
    return evaluateCurvePhase64(snapshot, parameter, {
      parameter,
      index,
      width,
      local: parameter === total ? 1 : (parameter - start) / width,
    });
  };
}
