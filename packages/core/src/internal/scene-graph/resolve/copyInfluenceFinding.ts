import type { IAutoMovieConstraintError } from "@automovie/interface";

/** A copy operation requires a blend between the owner and source. */
export function copyInfluenceFinding(
  path: string,
  value: number,
): IAutoMovieConstraintError | null {
  if (value < 0 || value > 1)
    return {
      domain: "constraint",
      kind: "range",
      severity: "error",
      path,
      value,
      expected: "A blend influence from 0 to 1 inclusive.",
      reason: `copy driver influence must be between 0 and 1, but was ${value}`,
      fix: "Choose an influence from 0 to 1.",
    };
  return null;
}
