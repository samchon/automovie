import { AutoMovieEngineMotionCourse } from "@automovie/engine";

import type { AutoMovieArchetypeCourse } from "../AutoMovieArchetypeCourse";
import { ArchetypeCourseLegs } from "./ArchetypeCourseLegs";

/*
 * A timed course planned by the engine's `AutoMovieEngineMotionCourse`, its
 * failure turned into the archetype's refusal.
 *
 * `AutoMovieArchetypeCourse.timed` is its one caller; `CourseWheelTravel`
 * reads the quadrature rule and piece count the course measures with.
 */
export namespace ArchetypeCourseTimed {
  /*
   * Pieces each sample interval is cut into for the arc-length table and the
   * bend scan.
   */
  export const PIECES: number = AutoMovieEngineMotionCourse.PIECES;

  /*
   * Gauss-Legendre nodes on [-1, 1] and their weights, five points: exact for
   * polynomials to degree nine.
   */
  export const GAUSS: readonly (readonly [number, number])[] =
    AutoMovieEngineMotionCourse.GAUSS;

  /*
   * A timed course made ready to sample, as `AutoMovieArchetypeCourse.timed`
   * documents it.
   * Parameter archetype: The name a refusal carries.
   * Parameter samples: The samples.
   * Returns: The plan.
   */
  export function plan(
    archetype: string,
    samples: readonly AutoMovieArchetypeCourse.ISample[],
  ): AutoMovieArchetypeCourse.IPlan {
    return {
      ...ArchetypeCourseLegs.admit(
        archetype,
        AutoMovieEngineMotionCourse.timed(samples),
      ),
      course: { kind: "timed", samples },
    };
  }
}
