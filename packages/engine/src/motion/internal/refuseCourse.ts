import type { IAutoMovieMotionCourse } from "@automovie/interface";

import { MotionCourseFailure } from "./MotionCourseFailure";

/*
 * Raise a course defect, which `catchCourse` turns into the plan's failure at
 * the owner's boundary.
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
