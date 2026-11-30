import { AutoMovieEngineMotionCourse } from "@automovie/engine";

import type { AutoMovieArchetypeCourse } from "../AutoMovieArchetypeCourse";
import { ArchetypeCourseLegs } from "./ArchetypeCourseLegs";

/*
 * A timed course planned by the engine's `AutoMovieEngineMotionCourse`, its
 * failure turned into the archetype's refusal.
 *
 * `AutoMovieArchetypeCourse.timed` is its one caller.
 */
export namespace ArchetypeCourseTimed {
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
