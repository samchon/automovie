import type {
  IAutoMovieConstraintError,
  IAutoMovieResult,
} from "@automovie/interface";

/** Refuse one declared figure of a movement, keeping whatever still plays. */
export function refuseMovement<T>(
  finding: Pick<
    IAutoMovieConstraintError,
    "kind" | "path" | "value" | "expected" | "reason" | "fix" | "feasible" | "location"
  >,
  value: T,
): IAutoMovieResult.IFailure<T, IAutoMovieConstraintError> {
  return {
    success: false,
    value,
    errors: [{ domain: "constraint", severity: "error", ...finding }],
  };
}
