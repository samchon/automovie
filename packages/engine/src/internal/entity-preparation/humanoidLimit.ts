import type {
  IAutoMovieJointConstraint,
  IAutoMovieJointSpherical,
} from "@automovie/interface";

/*
 * A humanoid bone's clinical limit, free when the bone has none and the
 * default table names none.
 */
export function humanoidLimit(
  constraint: IAutoMovieJointConstraint | undefined,
): IAutoMovieJointSpherical["limit"] {
  return constraint === undefined
    ? { type: "free" }
    : { type: "clinical", constraint };
}
