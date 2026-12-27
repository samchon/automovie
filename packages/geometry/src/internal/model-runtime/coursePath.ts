import type {
  IAutoMovieModelCourseOval,
  IAutoMovieModelCoursePath,
} from "@automovie/interface";

import type { ICoursePath } from "./ICoursePath";
import { prepareCourseLine } from "./prepareCourseLine";
import { readCourseLine } from "./readCourseLine";

/**
 * Read a course of straights and arcs by the way along it.
 *
 * An oval is the closed path of two straights and two half circles that starts at the `-X`
 * side of its middle.
 *
 * A copy with a length of its own lies between two places of the path at symmetric arc
 * distance whose chord has that exact length, as the link of a chain does on its pitch line.
 * Its middle and its direction are those of that chord.
 */
export function coursePath(
  course: IAutoMovieModelCourseOval | IAutoMovieModelCoursePath,
): ICoursePath {
  return readCourseLine(prepareCourseLine(course), course.link);
}
