import type {
  IAutoMovieJointConstraint,
  IAutoMovieJointSpherical,
} from "@automovie/interface";

/** The limit of a ball whose bone states a range, free when it states none. */
export function clinicalLimit(
  constraint: IAutoMovieJointConstraint | null,
): IAutoMovieJointSpherical["limit"] {
  return constraint === null
    ? { type: "free" }
    : { type: "clinical", constraint };
}
