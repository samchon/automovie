import type { AutoMovieCompilerCheckJudging } from "../../services/AutoMovieCompilerCheckJudging";

/** Compare a value with inclusive bounds. */
export function judgeMeasurement(
  { unit, minimum, maximum }: AutoMovieCompilerCheckJudging.IMeasurementCriterion,
  value: number,
): AutoMovieCompilerCheckJudging.IVerdict {
  return {
    state:
      value >= (minimum ?? -Infinity) && value <= (maximum ?? Infinity)
        ? "passed"
        : "failed",
    message: `${value} ${unit}. Required ${minimum ?? "−∞"} through ${maximum ?? "∞"} ${unit}.`,
  };
}
