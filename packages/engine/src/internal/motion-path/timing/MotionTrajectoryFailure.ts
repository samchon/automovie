import type { IAutoMovieMotionTrajectoryFailure } from "@automovie/interface";

/**
 * A trajectory defect raised deep inside planning (`refuseTrajectory`) and caught once
 * at the owner's boundary (`catchTrajectory`), where it becomes the `IFailure` of
 * the plan's result. Planning reads a trajectory in one pass whose helpers each
 * find their own defects, so a throw carries the first one out without
 * threading a result through every helper; nothing outside
 * `AutoMovieEngineMotionTrajectoryPlanner` ever sees it.
 */
export class MotionTrajectoryFailure extends Error {
  public constructor(
    /* The defect, in the fields an author changes. */
    public readonly failure: IAutoMovieMotionTrajectoryFailure,
  ) {
    super(`${failure.axis}: ${failure.reason}`);
  }
}
