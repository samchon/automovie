import type { IAutoMovieMotionCourse } from "@automovie/interface";

import { catchCourse } from "./internal/motionCourseFailure";
import { motionCourseLegs } from "./internal/motionCourseLegs";
import { motionCourseTimed } from "./internal/motionCourseTimed";

/**
 * Where a moving entity goes and how fast, for any entity: the engine's owner
 * of `IAutoMovieMotionCourse`.
 *
 * A course of legs lays its straights, circular turns and clothoids end to end
 * and drives them on the engine's speed profile: without speed marks, a
 * constant acceleration from the start speed to the cruising speed and a
 * constant braking to the end speed; with a mark at each leg's end, each leg
 * from the speed it starts at to its mark at the course's rates, holding the
 * faster of the two, so a car brakes late into a slow corner. A leg may climb
 * at a constant grade, be driven in reverse, and end in a pause at a stop. A
 * timed course passes through points at stated seconds on a monotone-limited
 * cubic Hermite path. Both plan into the same `IPlan`, a pure function of film
 * seconds.
 *
 * Curvature is piecewise constant on straights and turns, which is what lets a
 * steering angle, a lean or a crank be read from it in closed form, but it
 * jumps where they meet. A clothoid leg runs it linearly instead, and a
 * course's `transition` inserts clothoids at every join where it would jump, so
 * whatever is read from the curvature stays continuous (#4329, G12). The plan
 * publishes the jumps that remain (`steps`) and the clothoid stretches
 * (`easements`) for a steering-rate admission. A course that uses neither
 * clothoids nor a transition plans to the same states, bit for bit, as the
 * archetype course it moved from.
 */
export namespace AutoMovieEngineMotionCourse {
  /**
   * Plan a course of legs.
   *
   * @param course The course.
   * @returns The plan, or the first defect: no leg; a length, radius, cruising
   *   speed or given rate that is not positive; a rate missing where the course
   *   speeds up or slows; a turn of no angle; a negative speed; speed marks
   *   that do not give one per leg; `endSpeed` beside marks; a mark or end
   *   speed outside what its leg reaches from the speed before it (with the
   *   reachable range); a start speed above the cruising speed of a course
   *   without marks; a pause that is not positive or falls where the entity
   *   does not stop; or a transition that is not positive or takes more from a
   *   leg than its length (with the longest that fits).
   */
  export function plan(
    course: IAutoMovieMotionCourse.ICourse,
  ): IAutoMovieMotionCourse.IResult {
    return catchCourse(
      (): IAutoMovieMotionCourse.IPlan => motionCourseLegs.plan(course),
    );
  }

  /**
   * Plan a timed course: it passes through every sample's point at its film
   * second, with continuous position and velocity. Equal consecutive points
   * hold at zero speed, and an interior hold must leave the way it arrived to
   * keep its facing.
   *
   * @param samples The samples, at least two, their seconds strictly
   *   increasing.
   * @returns The plan, or the first defect: fewer than two samples, seconds
   *   that do not increase, or an interior hold that would change the facing.
   */
  export function timed(
    samples: readonly IAutoMovieMotionCourse.ISample[],
  ): IAutoMovieMotionCourse.IResult {
    return catchCourse(
      (): IAutoMovieMotionCourse.IPlan => motionCourseTimed.plan(samples),
    );
  }

  /**
   * The five-point Gauss-Legendre rule a timed course measures its arc length
   * with, as nodes on [-1, 1] and weights: exact for polynomials to degree
   * nine. A reader that measures another curve along a timed course's pieces,
   * such as a wheel's offset path, uses the same rule and `PIECES`, so its
   * lengths agree with the course's.
   */
  export const GAUSS: readonly (readonly [number, number])[] =
    motionCourseTimed.GAUSS;

  /**
   * The pieces each interval of a timed course is cut into for its arc-length
   * table and its bend scan.
   */
  export const PIECES: number = motionCourseTimed.PIECES;
}
