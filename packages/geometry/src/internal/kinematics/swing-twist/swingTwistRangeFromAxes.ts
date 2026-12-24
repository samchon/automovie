import type {
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieJointRotationFrame,
} from "@automovie/interface";

/**
 * The frame that a limit of swing and twist is read in: the axes of the bone, else those of
 * the limit, with the rest frame that the limit states. None where nobody states axes.
 */
export function swingTwistRangeFromAxes(
  axes: IAutoMovieJointAxes | undefined,
  constraint: IAutoMovieJointConstraint | null,
): IAutoMovieJointRotationFrame | undefined {
  const stated: IAutoMovieJointAxes | undefined = axes ?? constraint?.swingTwist?.axes;
  return stated === undefined
    ? undefined
    : { axes: stated, frame: constraint?.swingTwist?.frame };
}