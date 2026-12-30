import type { IAutoMovieConstraintError } from "@automovie/interface";

/**
 * Tell that a placed observation is not what was expected of it.
 *
 * @param overshoot How far a measured value is beyond its limit, in the unit of the value.
 */
export function placementError(
  path: string,
  value: unknown,
  expected: string,
  overshoot?: number,
): IAutoMovieConstraintError {
  return {
    domain: "constraint",
    kind: overshoot === undefined ? "type" : "physics",
    severity: "error",
    path,
    value,
    expected,
    overshoot,
    reason: `The placed observation is not ${expected}.`,
    fix: "Check the source transform, assignment and authored limits.",
  };
}
