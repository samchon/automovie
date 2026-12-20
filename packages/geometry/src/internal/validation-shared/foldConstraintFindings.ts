import type {
  IAutoMovieConstraintError,
  IAutoMovieConstraintViolation,
} from "@automovie/interface";

import type { IConstraintFindings } from "./IConstraintFindings";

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
      reason: violation.reason ?? violation.expected,
      fix: violation.fix ?? `Use a value for ${violation.path} that meets the requirement (${violation.expected})`,
    };
    (finding.severity === "error" ? errors : warnings).push(finding);
  }
  return { errors, ...(warnings.length === 0 ? {} : { warnings }) };
}
