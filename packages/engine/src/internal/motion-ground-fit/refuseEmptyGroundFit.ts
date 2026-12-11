import type { IAutoMovieConstraintError, IAutoMovieResult } from "@automovie/interface";

/** Locate an empty support list at its entry point. */
export function refuseEmptyGroundFit(path: string): IAutoMovieResult.IFailure<IAutoMovieConstraintError> {
  return {
    success: false,
    errors: [{
      domain: "constraint", kind: "range", severity: "error", path, value: 0,
      expected: "at least one support point",
      reason: "no support point carries the plane",
      fix: "give the plane at least one support point",
    }],
  };
}
