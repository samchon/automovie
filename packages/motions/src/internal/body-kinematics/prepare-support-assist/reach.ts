import type {
  IAutoMovieMotionMeetingRole,
  IAutoMovieResolveMutualGoal,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

/**
 * A role's right-angle working reach and its full arm length in metres.
 */
export function reach({
  body,
}: IAutoMovieMotionMeetingRole): Omit<
  IAutoMovieResolveMutualGoal.ISide,
  "shoulder"
> {
  const { upperArm, forearm }: IAutoMovieMotionHumanBody["measure"] =
    body.measure;
  return {
    reach: Math.hypot(upperArm, forearm),
    limit: upperArm + forearm,
  };
}
