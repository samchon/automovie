import { AutoMovieCoreMotionHop } from "@automovie/core";
import type {
  IAutoMovieErrorLocation,
  IAutoMovieMotionCourseHop,
} from "@automovie/interface";

import type { IMovementRoot } from "../IMovementRoot";
import type { MovementResult } from "../MovementResult";
import { bindCoursePlan } from "./bindCoursePlan";

/**
 * Hop on one spring leg.
 *
 * Blickhan's spring-mass model (1989, J Biomech 22:1217) in the closed form of
 * `AutoMovieCoreMotionHop.prepare`. The kernel refuses a travelling hop and a
 * leg that collapses.
 */
export function prepareHopCourse(
  course: IAutoMovieMotionCourseHop,
  location: IAutoMovieErrorLocation,
): MovementResult<IMovementRoot> {
  const start: number = course.start ?? 0;
  return bindCoursePlan(
    AutoMovieCoreMotionHop.prepare({
      mass: course.mass,
      stiffness: course.stiffness,
      leg: course.leg,
      apex: course.apex,
      distance: course.distance,
      count: course.count,
      origin: course.origin,
      direction: { x: 0, y: 0, z: 1 },
    }),
    location,
    start,
    (plan: AutoMovieCoreMotionHop.IPlan): Partial<IMovementRoot> => ({
      compression: {
        greatest: plan.hops[0]!.compression,
        at: (t: number): number => course.leg - plan.leg(t - start),
      },
    }),
  );
}
