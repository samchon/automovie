import type { IAutoMovieMotionCourse } from "@automovie/interface";

import { MotionCourseFailure } from "./MotionCourseFailure";

/*
 * Run a planner and turn its first defect (`refuseCourse`) into the failure
 * result; any other error is a defect of the engine and propagates.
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
