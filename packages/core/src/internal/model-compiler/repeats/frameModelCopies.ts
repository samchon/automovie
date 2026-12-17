import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelRepeat,
} from "@automovie/interface";

import type { IModelCoursePlace } from "./IModelCoursePlace";
import { checkModelCount } from "./checkModelCount";
import { placeModelCircle } from "./placeModelCircle";
import { placeModelHelix } from "./placeModelHelix";
import { placeModelLine } from "./placeModelLine";
import { placeModelOval } from "./placeModelOval";

/** What moves and turns a copy from the repeat's frame to its own. */
export type ModelCopyPlace = Pick<
  IAutoMovieModelAnchor,
  "spread" | "offset" | "turn"
>;

/**
 * State where each copy of a repeat stands, from the repeat's frame.
 *
 * @throws {Error} If the repeat states what its course does not take or leaves
 *   out what it asks for.
 */
export function frameModelCopies(
  repeat: IAutoMovieModelRepeat,
): readonly ModelCopyPlace[] {
  const { course, count, spacing, pattern } = repeat;
  if (course.type !== "line" && pattern !== undefined)
    throw new Error("only a line has a pattern of steps");
  switch (course.type) {
    case "oval":
      if (count !== undefined || typeof spacing === "object")
        throw new Error("an oval has the copies its spacing in metres gives");
      return placeModelOval(course, spacing).map(state);
    case "line":
      return placeModelLine(course, repeat).map(state);
    case "circle":
    case "helix":
    case "span": {
      if (spacing !== undefined)
        throw new Error(`a ${course.type} takes a count and no spacing`);
      const whole: number = checkModelCount(count);
      if (course.type === "circle")
        return placeModelCircle(course, whole).map(state);
      if (course.type === "helix")
        return placeModelHelix(course, whole).map(state);
      const { to, space = "between" } = course;
      return Array.from(
        { length: whole },
        (_: unknown, index: number): ModelCopyPlace => ({
          spread: { index, count: whole, to, space },
        }),
      );
    }
  }
}

function state({ position, heading }: IModelCoursePlace): ModelCopyPlace {
  return { offset: position, turn: { y: heading } };
}
