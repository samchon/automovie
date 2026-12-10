import type {
  IAutoMovieConstraintError,
  IAutoMovieConstraintViolation,
} from "@automovie/interface";

/** Preserve constraint evidence and partition it in occurrence order. */
export function foldConstraintFindings(
  findings: readonly IAutoMovieConstraintViolation[],
): IConstraintFindings {
  const errors: IAutoMovieConstraintError[] = [];
  const warnings: IAutoMovieConstraintError[] = [];
  for (const violation of findings) {
    const finding: IAutoMovieConstraintError = {
      ...violation,
      domain: "constraint",
      reason: violation.expected,
      fix: `Correct the authored value at ${violation.path} to meet the stated condition`,
    };
    (finding.severity === "error" ? errors : warnings).push(finding);
  }
  return { errors, ...(warnings.length === 0 ? {} : { warnings }) };
}

interface IConstraintFindings {
  errors: readonly IAutoMovieConstraintError[];
  warnings?: readonly IAutoMovieConstraintError[];
}
