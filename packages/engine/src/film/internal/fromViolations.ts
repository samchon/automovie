import { IAutoMovieConstraintViolation } from "@automovie/interface";
import type { IAutoMovieAuthoringDiagnostic } from "@automovie/interface";

/*
 * Translate one gate's constraint violations into authoring diagnostics.
 */
export function fromViolations(
  phase: "stage" | "blocking" | "performance",
  code: "stage-invalid" | "blocking-invalid" | "performance-invalid",
  violations: readonly IAutoMovieConstraintViolation[],
): IAutoMovieAuthoringDiagnostic[] {
  return violations.map(
    (
      violation: IAutoMovieConstraintViolation,
    ): IAutoMovieAuthoringDiagnostic => ({
      code,
      phase,
      path: violation.path,
      fact: `${violation.expected}; received ${JSON.stringify(violation.value)}.`,
      impact: `The ${phase} gate cannot emit a trustworthy registered shot while this constraint is unsatisfied.`,
      recovery: `Correct ${violation.path} according to the stated bound, then compile the same registered export again.`,
      violation,
    }),
  );
}
