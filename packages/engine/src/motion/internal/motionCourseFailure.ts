import type { IAutoMovieMotionCourse } from "@automovie/interface";

/*
 * A course defect raised deep inside planning (`refuseCourse`) and caught once
 * at the owner's boundary (`catchCourse`), where it becomes the `IFailure` of
 * the plan's result. Planning reads a course in one pass whose helpers each
 * find their own defects, so a throw carries the first one out without
 * threading a result through every helper; nothing outside
 * `AutoMovieEngineMotionCourse` ever sees it.
 */
export class MotionCourseFailure extends Error {
  public constructor(
    /* The defect, in the fields an author changes. */
    public readonly failure: IAutoMovieMotionCourse.IFailure,
  ) {
    super(`${failure.axis}: ${failure.reason}`);
  }
}
