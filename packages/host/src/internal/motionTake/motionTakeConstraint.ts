import type { IAutoMovieConstraintError } from "@automovie/interface";

/** A finding of a take operation, with the compared source and authored value. */
export function motionTakeConstraint(
  path: string,
  value: unknown,
  expected: string,
  reason: string,
  fix: string,
): IAutoMovieConstraintError {
  return {
    domain: "constraint",
    kind: "temporal",
    severity: "error",
    path,
    value,
    expected,
    reason,
    fix,
  };
}
