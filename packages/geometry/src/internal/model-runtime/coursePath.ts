import type {
  IAutoMovieModelCourseOval,
  IAutoMovieModelCoursePath,
} from "@automovie/interface";

import type { ICoursePath } from "./ICoursePath";
import { prepareCourseLine } from "./prepareCourseLine";
import { readCourseLine } from "./readCourseLine";
import { sharedCourseLinks } from "./sharedCourseLinks";

/**
 * Read a course of straights and arcs by the way along it.
 *
 * An oval is the closed path of two straights and two half circles that starts at the `-X`
 * side of its middle.
 *
 * By default a rigid copy spans a chord centred at its own arc distance. With
 * shared ends each chord starts where the preceding chord ends. In either
 * case the chord gives the copy's middle and direction.
 */
export function coursePath(
  course: IAutoMovieModelCourseOval | IAutoMovieModelCoursePath,
): ICoursePath {
  const line = prepareCourseLine(course);
  if (course.type === "path" && course.sharedEnds) {
    if (course.closed || course.turns === false || !course.link || course.link <= 0 || course.link >= line.way)
      throw new RangeError("Shared ends require a turning open path and a positive link shorter than the path");
    const frames = sharedCourseLinks(line, course.link);
    let straight = 0;
    for (const piece of course.pieces) {
      if ("radius" in piece) break;
      straight += piece.length;
    }
    return {
      length: line.way, ways: line.ways, closed: false,
      chain: { straight, frames }, at: (way) => frames(way, 1)[0]!,
    };
  }
  return readCourseLine(line, course.link);
}
