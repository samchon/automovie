import type { IAutoMovieConstraintError } from "@automovie/interface";

/** Name one contradiction of a world layout at its input path. */
export function placementFinding(
  kind: IAutoMovieConstraintError["kind"],
  path: string,
  value: unknown,
  expected: string,
  reason: string,
  fix: string,
): IAutoMovieConstraintError {
  return {
    domain: "constraint",
    kind,
    severity: "error",
    path,
    value,
    expected,
    reason,
    fix,
  };
}
