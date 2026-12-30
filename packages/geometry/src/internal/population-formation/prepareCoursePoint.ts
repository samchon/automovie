import type {
  IAutoMoviePopulationLayoutPath,
  IAutoMoviePopulationPlacement,
  IAutoMovieVector3,
} from "@automovie/interface";

import { seededValue } from "../numeric-seeds/seedMixing/seededValue";
import type { IPopulationCourse } from "./IPopulationCourse";
import type { IPopulationPreparedLayouts } from "./IPopulationPreparedLayouts";
import type { PopulationPointReader } from "./PopulationPointReader";
import { courseDistance } from "./courseDistance";
import { courseRoom } from "./courseRoom";
import { dressPopulationPoint } from "./dressPopulationPoint";
import { populationCourse } from "./populationCourse";
import { preparePopulationFrame } from "./preparePopulationFrame";

/**
 * Prepare the places along a course: spaced by its length and moved across it.
 * The members of a course without length stand on its point, and one whose route
 * the population does not carry has no place.
 */
export function prepareCoursePoint(
  population: IAutoMoviePopulationPlacement,
  layout: IAutoMoviePopulationLayoutPath,
  prepared?: IPopulationPreparedLayouts,
): PopulationPointReader {
  const { seed, count, routes = [] } = population;
  const course: IPopulationCourse | null = prepared?.course === undefined
    ? populationCourse(layout.along, routes, preparePopulationFrame(population).local)
    : prepared.course(layout.along);
  if (course === null) return (): null => null;
  const { side = 0, lateralJitter = 0, spacing, dressing } = layout;
  const room: number =
    spacing === undefined ? Infinity : courseRoom(layout, course);
  return (slot, ratios): IAutoMovieVector3 | null => {
    if (slot >= room) return null;
    const { position, direction } = course.at(
      courseDistance(layout, course, slot, count),
    );
    const across: number =
      side +
      (lateralJitter === 0
        ? 0
        : (seededValue(seed, slot, 0x6a697474) * 2 - 1) * lateralJitter);
    return dressPopulationPoint(
      seed,
      slot,
      dressing,
      {
        x: position.x - direction.z * across,
        y: position.y,
        z: position.z + direction.x * across,
      },
      ratios,
    );
  };
}
