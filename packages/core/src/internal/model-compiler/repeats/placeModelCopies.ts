import type { IAutoMovieModelRepeat } from "@automovie/interface";

import type { IModelCoursePlace } from "./IModelCoursePlace";
import { checkModelCount } from "./checkModelCount";
import { placeModelCircle } from "./placeModelCircle";
import { placeModelLine } from "./placeModelLine";
import { placeModelOval } from "./placeModelOval";

/**
 * Place the copies of a repeat on its course.
 *
 * @throws {Error} If the repeat states what its course does not take or leaves
 *   out what it asks for.
 */
export function placeModelCopies({
  course,
  count,
  spacing,
}: IAutoMovieModelRepeat): IModelCoursePlace[] {
  switch (course.type) {
    case "oval":
      if (count !== undefined)
        throw new Error("an oval has the copies its spacing gives, not a count");
      return placeModelOval(course, spacing);
    case "circle":
      if (spacing !== undefined)
        throw new Error("a circle is shared by a count, not a spacing");
      return placeModelCircle(course, checkModelCount(count));
    case "line":
      return placeModelLine(course, checkModelCount(count), spacing);
  }
}
