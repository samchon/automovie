import type {
  IAutoMovieConstraintError,
  IAutoMovieResult,
} from "@automovie/interface";

/** Leave the previous contacts untouched on a missed event. */
export function closureError(
  path: string, value: unknown, expected: string,
): IAutoMovieResult.IFailure<null, IAutoMovieConstraintError> {
  return {
    success: false,
    value: null,
    errors: [
      {
        domain: "constraint",
        severity: "error",
        kind: "physics",
        path,
        value,
        expected,
        reason: "The closure cannot engage or release at this material site.",
        fix: `Provide ${expected}.`,
      },
    ],
  };
}
