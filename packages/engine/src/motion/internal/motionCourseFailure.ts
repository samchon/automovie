import type { IAutoMovieMotionCourse } from "@automovie/interface";

/*
 * A course defect raised deep inside planning and caught once at the owner's
 * boundary, where it becomes the `IFailure` of the plan's result. Planning
 * reads a course in one pass whose helpers each find their own defects, so a
 * throw carries the first one out without threading a result through every
 * helper; nothing outside `AutoMovieEngineMotionCourse` ever sees it.
 */
export class MotionCourseFailure extends Error {
  public constructor(
    /* The defect, in the fields an author changes. */
    public readonly failure: IAutoMovieMotionCourse.IFailure,
  ) {
    super(`${failure.axis}: ${failure.reason}`);
  }
}

/*
 * Raise a course defect.
 */
export function refuseCourse(
  axis: string,
  value: unknown,
  reason: string,
  fix: string,
  feasible: IAutoMovieMotionCourse.IRange | null = null,
): never {
  throw new MotionCourseFailure({
    success: false,
    axis,
    value,
    feasible,
    reason,
    fix,
  });
}

/*
 * Run a planner and turn its first defect into the failure result; any other
 * error is a defect of the engine and propagates.
 */
export function catchCourse(
  plan: () => IAutoMovieMotionCourse.IPlan,
): IAutoMovieMotionCourse.IResult {
  try {
    return { success: true, plan: plan() };
  } catch (error) {
    if (error instanceof MotionCourseFailure) return error.failure;
    throw error;
  }
}
