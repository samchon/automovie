import type { IAutoMovieJointConstraint } from "@automovie/interface";

/**
 * Read the constraint the readings are ranked by.
 *
 * A constraint gated by swing and twist is copied with that gate set aside.
 */
export function boxJointOvershoot(
  constraint: IAutoMovieJointConstraint,
): IAutoMovieJointConstraint {
  return constraint.swingTwist === undefined || constraint.swingTwist === null
    ? constraint
    : { ...constraint, swingTwist: null };
}
