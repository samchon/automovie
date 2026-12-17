import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelRepeat,
} from "@automovie/interface";

import type { IModelCoursePlace } from "./IModelCoursePlace";
import { checkModelCount } from "./checkModelCount";
import { placeModelCircle } from "./placeModelCircle";
import { placeModelHelix } from "./placeModelHelix";
import { type IModelLinePlaces, placeModelLine } from "./placeModelLine";
import { placeModelOffset } from "./placeModelOffset";
import { placeModelOval } from "./placeModelOval";
import { stepsOn } from "./stepsOn";

/** What moves and turns a copy from the repeat's frame to its own. */
export type ModelCopyPlace = Pick<
  IAutoMovieModelAnchor,
  "spread" | "offset" | "turn"
>;

/** The copies of a repeat on its course. */
export interface IModelCourse {
  /** Where each copy stands; at least one. */
  readonly places: readonly ModelCopyPlace[];

  /** What follows the last copy: the first, one more step or nothing. */
  readonly after: "first" | ModelCopyPlace | null;
}

/**
 * State where each copy of a repeat stands, from the repeat's frame.
 *
 * @throws {Error} If the repeat states what its course does not take or leaves
 *   out what it asks for.
 */
export function frameModelCopies(repeat: IAutoMovieModelRepeat): IModelCourse {
  const { course, count, spacing, pattern } = repeat;
  if (course.type !== "line" && pattern !== undefined)
    throw new Error("only a line has a pattern of steps");
  if (course.type === "oval") {
    if (count !== undefined || typeof spacing === "object")
      throw new Error("an oval has the copies its spacing in metres gives");
    return {
      places: placeModelOval(course, spacing).map(state),
      after: "first",
    };
  }
  if (course.type === "line") {
    const { places, end }: IModelLinePlaces = placeModelLine(course, repeat);
    return { places: places.map(state), after: end === null ? null : state(end) };
  }
  if (spacing !== undefined)
    throw new Error(`a ${course.type} takes a count and no spacing`);
  const whole: number = checkModelCount(count);
  switch (course.type) {
    case "circle":
      return { places: placeModelCircle(course, whole).map(state), after: "first" };
    case "helix":
      return stepped(placeModelHelix(course, whole + 1));
    case "offset":
      return stepped(placeModelOffset(course, whole + 1));
    case "span": {
      const { to, space = "between" } = course;
      return {
        places: Array.from(
          { length: whole },
          (_: unknown, index: number): ModelCopyPlace => ({
            spread: { index, count: whole, to, space },
          }),
        ),
        // The second of two places between both ends is the far one, and one
        // more place moves none of an octave's.
        after:
          space === "start"
            ? { spread: { index: 1, count: 2, to } }
            : stepsOn(space)
              ? { spread: { index: whole, count: whole + 1, to, space } }
              : null,
      };
    }
  }
}

/** Copies whose last place belongs to the one that would follow them. */
function stepped(places: readonly IModelCoursePlace[]): IModelCourse {
  const stated: ModelCopyPlace[] = places.map(state);
  const after: ModelCopyPlace = stated.pop()!;
  return { places: stated, after };
}

function state({ position, heading }: IModelCoursePlace): ModelCopyPlace {
  return { offset: position, turn: { y: heading } };
}
