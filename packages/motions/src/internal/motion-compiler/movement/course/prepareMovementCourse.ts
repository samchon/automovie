import {
  AutoMovieCoreMotionFlight,
  AutoMovieCoreMotionJet,
  AutoMovieCoreMotionOrbit,
} from "@automovie/core";
import type {
  IAutoMovieErrorLocation,
  IAutoMovieMotionCourse,
  IAutoMovieMotionTravel,
} from "@automovie/interface";

import type { IMovementRoot } from "../IMovementRoot";
import type { MovementResult } from "../MovementResult";
import type { PrepareMovement } from "../PrepareMovement";
import { refuseMovement } from "../refuseMovement";
import { bindCoursePlan } from "./bindCoursePlan";
import { prepareHopCourse } from "./prepareHopCourse";
import { prepareOrbitCourse } from "./prepareOrbitCourse";
import { preparePathCourse } from "./preparePathCourse";
import { preparePlacementCourse } from "./preparePlacementCourse";
import { preparePlaningCourse } from "./preparePlaningCourse";
import { prepareSailCourse } from "./prepareSailCourse";
import { prepareStatesCourse } from "./prepareStatesCourse";

/**
 * Prepare what a root follows.
 *
 * Winged flight follows the FAA Airplane Flying Handbook, FAA-H-8083-3C,
 * through `AutoMovieCoreMotionFlight`. A pulsed jet follows Xu and Dabiri
 * (2020, Sci Adv 6:eaaz3194) through `AutoMovieCoreMotionJet`. A staged launch
 * is `AutoMovieCoreMotionOrbit.ascend`. Every other course has its own service.
 *
 * @param course The course.
 * @param travels The driven joints, for a course that its rotors carry.
 * @param start The film second a course without a clock starts from.
 * @param location The moved entity, for the findings.
 * @param prepare The movement service, for a carrier.
 * @returns The root's motion or the course's findings.
 */
export function prepareMovementCourse(
  course: IAutoMovieMotionCourse,
  travels: readonly IAutoMovieMotionTravel[],
  start: number,
  location: IAutoMovieErrorLocation,
  prepare: PrepareMovement,
): MovementResult<IMovementRoot> {
  switch (course.type) {
    case "ascent":
      return bindCoursePlan(AutoMovieCoreMotionOrbit.ascend(course), location);
    case "flight":
      return bindCoursePlan(
        AutoMovieCoreMotionFlight.prepare(course),
        location,
        0,
        ({ legs }: AutoMovieCoreMotionFlight.IPlan): Partial<IMovementRoot> => ({
          legs,
        }),
      );
    case "translation":
      return refuseMovement({
        kind: "type",
        path: "$input.course",
        value: course,
        expected: "a course the compiler has a service for",
        reason: "The compiler has no service for constant translation yet.",
        fix: "Give a planned trajectory.",
        location,
      }, null);
    case "trajectory":
      return bindCoursePlan(
        AutoMovieCoreMotionFlight.along({
          plan: course.plan,
          ...(course.bank === undefined ? {} : { bank: course.bank }),
        }),
        location,
      );
    case "jet":
      return bindCoursePlan(
        AutoMovieCoreMotionJet.prepare(course, course.reverseAt),
        location,
      );
    case "states":
      return prepareStatesCourse(
        course,
        location.subject,
        travels.find((travel) => travel.type === "rotors"),
        travels.find((travel) => travel.type === "rate"),
      );
    case "hop":
      return prepareHopCourse(course, location);
    case "orbit":
      return prepareOrbitCourse(course, location);
    case "path":
      return preparePathCourse(course, location);
    case "placement":
      return preparePlacementCourse(course, location, prepare);
    case "planing":
      return preparePlaningCourse(course, location, start);
    case "sail":
      return prepareSailCourse(course, location, start);
  }
}
