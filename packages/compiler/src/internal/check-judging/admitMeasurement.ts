import type { AutoMovieCompilerCheckJudging } from "../../services/AutoMovieCompilerCheckJudging";

/** Require a unit and at least one bound, in order. */
export function admitMeasurement(
  { unit, minimum, maximum }: AutoMovieCompilerCheckJudging.IMeasurementCriterion,
): AutoMovieCompilerCheckJudging.IVerdict | null {
  return unit.trim().length !== 0 &&
    (minimum !== undefined || maximum !== undefined) &&
    (minimum ?? -Infinity) <= (maximum ?? Infinity)
    ? null
    : {
        state: "failed",
        message:
          "Provide a unit and at least one bound, with the minimum not above the maximum.",
      };
}
