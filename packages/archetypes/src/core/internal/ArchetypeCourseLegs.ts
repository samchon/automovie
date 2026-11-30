import { AutoMovieEngineMotionCourse } from "@automovie/engine";
import type { IAutoMovieMotionCourse } from "@automovie/interface";

import type { AutoMovieArchetypeCourse } from "../AutoMovieArchetypeCourse";
import { AutoMovieArchetypeRefusal } from "../AutoMovieArchetypeRefusal";

/*
 * A course of legs planned by the engine's `AutoMovieEngineMotionCourse`, its
 * failure turned into the archetype's refusal with the same axis, value,
 * feasible range, reason and fix.
 *
 * `AutoMovieArchetypeCourse.plan` reads the plan.
 */
export namespace ArchetypeCourseLegs {
  /*
   * A course of legs made ready to sample, as `AutoMovieArchetypeCourse.plan`
   * documents it.
   * Parameter archetype: The name a refusal carries.
   * Parameter course: The course.
   * Returns: The plan.
   */
  export function plan(
    archetype: string,
    course: AutoMovieArchetypeCourse.ICourse,
  ): AutoMovieArchetypeCourse.IPlan {
    return {
      ...admit(archetype, AutoMovieEngineMotionCourse.plan(course)),
      course,
    };
  }

  /*
   * The engine's plan, or its failure thrown as the archetype's refusal.
   * Parameter archetype: The name a refusal carries.
   * Parameter result: The engine's result.
   * Returns: The plan.
   */
  export function admit(
    archetype: string,
    result: IAutoMovieMotionCourse.IResult,
  ): IAutoMovieMotionCourse.IPlan {
    if (result.success) return result.plan;
    throw new AutoMovieArchetypeRefusal({
      kind: "parameter",
      archetype,
      axis: result.axis,
      value: result.value,
      feasible:
        result.feasible === null
          ? null
          : {
              kind: "range",
              minimum: result.feasible.minimum,
              maximum: result.feasible.maximum,
              unit: result.feasible.unit,
            },
      reason: result.reason,
      fix: result.fix,
    });
  }
}
