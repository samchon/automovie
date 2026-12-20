import type { IAutoMovieConstraintError } from "@automovie/interface";

/** A supplied iteration budget must allow the iterative solver to run. */
export function iterativeIKIterationFinding(
  path: string,
  iterations: number | null,
): IAutoMovieConstraintError | null {
  if (iterations === null || !(iterations <= 0)) return null;
  return {
    domain: "constraint",
    kind: "range",
    severity: "error",
    path,
    value: iterations,
    expected: "A positive iteration budget",
    reason: `world driver iterative IK iterations must be a positive integer within the safe-integer range, but was ${iterations}`,
    fix: "Supply a positive iteration budget or use null for the default",
  };
}
