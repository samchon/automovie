import { AutoMovieEngineMotionCourse } from "@automovie/engine";
import type {
  IAutoMovieMotionCourse,
  IAutoMovieSpeedProfile,
} from "@automovie/interface";

import type { AutoMovieArchetypeCourse } from "../AutoMovieArchetypeCourse";
import { AutoMovieArchetypeRefusal } from "../AutoMovieArchetypeRefusal";

/*
 * A course of legs planned by the engine's `AutoMovieEngineMotionCourse`, its
 * failure turned into the archetype's refusal with the same axis, value,
 * feasible range, reason and fix.
 *
 * `AutoMovieArchetypeCourse.plan` reads the plan, and `AutoMovieArchetypeBoat.row`
 * also reads its travelled distance to locate catches.
 */
export namespace ArchetypeCourseLegs {
  /*
   * A course of legs made ready to sample, as `AutoMovieArchetypeCourse.plan`
   * documents it.
   * Parameter archetype: The name a refusal carries.
   * Parameter course: The course.
   * Returns: The plan and its travelled distance reader in metres at a course
   * second.
   */
  export function plan(
    archetype: string,
    course: AutoMovieArchetypeCourse.ICourse,
  ): IPlanResult {
    const planned: IAutoMovieMotionCourse.IPlan = admit(
      archetype,
      AutoMovieEngineMotionCourse.plan(course),
    );
    // A course of legs always has its speed profile.
    const profile: IAutoMovieSpeedProfile.IProfile = planned.profile!;
    return {
      plan: { ...planned, course },
      distanceAt: (seconds: number): number => profile.at(seconds).distance,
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

  /** The result of `plan`. */
  export interface IPlanResult {
    /** The planned course, ready to sample. */
    plan: AutoMovieArchetypeCourse.IPlan;

    /** The distance travelled along the course by a course second, metres. */
    distanceAt: (seconds: number) => number;
  }
}
