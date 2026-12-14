import type { IAutoMovieConstraintError } from "@automovie/interface";

/** Report a missing remap endpoint pair on a curve-less driven driver. */
export function missingDrivenRange(path: string): IAutoMovieConstraintError {
  return {
    domain: "constraint",
    kind: "type",
    severity: "error",
    path,
    value: undefined,
    expected: "A declared pair of range endpoints.",
    reason: "driven driver without a curve requires inRange and outRange",
    fix: "Supply both remap ranges or use a curve.",
  };
}
