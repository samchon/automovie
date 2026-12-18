import type {
  AutoMovieModelSpace,
  IAutoMovieModelCourseLine,
  IAutoMovieModelRepeat,
} from "@automovie/interface";

import type { IModelCoursePlace } from "./IModelCoursePlace";
import { checkModelCount } from "./checkModelCount";
import { shareModelPlace } from "./shareModelPlace";
import { stepsOn } from "./stepsOn";

/** The copies on a line and the place one more step on. */
export interface IModelLinePlaces {
  readonly places: readonly IModelCoursePlace[];

  /** The end of the last copy's step, or `null` where the length has none. */
  readonly end: IModelCoursePlace | null;
}

/**
 * Place copies along a straight line.
 *
 * - A row at a spacing is as long as its steps and moves by its `align`, as
 *   `GridLocations` of build123d `fce780c8c0` (`src/build123d/build_common.py`)
 *   does with `to_align_offset`.
 * - Its count and its pattern are the "Fixed spacing", the "Fixed count and
 *   spacing" and the `SpacingPattern` of `placements_on_path` of FreeCAD
 *   `a0659e0f9d` (`src/Mod/Draft/draftobjects/patharray.py`): copies follow for
 *   as long as the length lasts, and the pattern starts again when it runs out.
 * - Copies that start their steps on a length stop before its end, as `arange`
 *   of NumPy `0532af47d6` takes `ceil((stop - start) / step)` values
 *   (`_calc_length` in `numpy/_core/src/multiarray/ctors.c`); the row is then
 *   the length.
 * - The fewest equal steps within a limit are its quotient rounded up, as
 *   `Calc::get_fragments_from_r` of OpenSCAD 2021.01 (`src/calc.cc`) divides a
 *   circle by `$fs`, and the most above one its quotient rounded down, the
 *   `auto-fill` of CSS Grid Level 1.
 *
 * @throws {Error} If what it states does not give one row, or a length or step is
 *   not positive.
 */
export function placeModelLine(
  course: IAutoMovieModelCourseLine,
  steps: Pick<IAutoMovieModelRepeat, "count" | "spacing" | "pattern">,
): IModelLinePlaces {
  const { along, align, length } = course;
  const { spacing, pattern } = steps;
  if (length !== undefined) positive(length, "length");
  let offsets: number[];
  let size: number;
  let after: number | null;
  if (typeof spacing === "number") {
    positive(spacing, "spacing");
    const starts: boolean = course.space === "start";
    if (course.space !== undefined && !starts)
      throw new Error(
        'copies at a distance from one another share a length only by "start"',
      );
    if ((steps.count === undefined) === (length === undefined))
      throw new Error("copies at a distance take either a count or a length");
    if (length !== undefined && pattern !== undefined)
      throw new Error("a pattern of steps takes a count");
    if (starts && length === undefined)
      throw new Error('copies at a distance start their steps only on a length');
    const count: number = checkModelCount(
      steps.count ??
        (starts
          ? Math.ceil(length! / spacing)
          : Math.floor(length! / spacing) + 1),
    );
    offsets = row(count + 1, pattern).map((at: number): number => at * spacing);
    after = offsets.pop()!;
    size = starts ? length! : offsets[count - 1]!;
  } else {
    if (length === undefined) throw new Error("copies share no stated length");
    if (pattern !== undefined)
      throw new Error("a pattern of steps takes a spacing in metres");
    if (spacing !== undefined && steps.count !== undefined)
      throw new Error("a limit on the steps gives the count");
    const count: number = checkModelCount(
      spacing === undefined
        ? steps.count
        : countPlaces(divide(length, spacing), course.space),
    );
    offsets = Array.from(
      { length: count },
      (_: unknown, i: number): number =>
        length * shareModelPlace(i, count, course.space),
    );
    after = stepsOn(course.space)
      ? length * shareModelPlace(count, count, course.space)
      : null;
    size = length;
  }
  const start: number =
    align === "min" ? 0 : align === "center" ? -size / 2 : -size;
  const place = (offset: number): IModelCoursePlace => ({
    position: { x: 0, y: 0, z: 0, [along]: start + offset },
    heading: 0,
  });
  return {
    places: offsets.map(place),
    end: after === null ? null : place(after),
  };
}

/** How many steps lie before each copy. */
function row(count: number, pattern: readonly number[] | undefined): number[] {
  if (pattern === undefined)
    return Array.from({ length: count }, (_: unknown, i: number): number => i);
  if (pattern.length === 0) throw new Error("its pattern has no step");
  for (const step of pattern) positive(step, "pattern's step");
  const places: number[] = [0];
  while (places.length < count)
    places.push(
      places[places.length - 1]! +
        pattern[(places.length - 1) % pattern.length]!,
    );
  return places;
}

/** The number of equal steps a limit allows over a length. */
function divide(
  length: number,
  limit: IAutoMovieModelRepeat.IMost | IAutoMovieModelRepeat.ILeast,
): number {
  if ("most" in limit) {
    positive(limit.most, "longest step");
    return Math.ceil(length / limit.most);
  }
  positive(limit.least, "shortest step");
  return Math.floor(length / limit.least);
}

/** The number of places that leave a number of steps. */
function countPlaces(
  steps: number,
  space: AutoMovieModelSpace = "between",
): number {
  if (typeof space === "object")
    throw new Error("a limit gives equal steps, and those of an octave are not");
  return space === "between" ? steps + 1 : space === "evenly" ? steps - 1 : steps;
}

function positive(value: number, name: string): void {
  if (!(value > 0 && value < Infinity))
    throw new Error(`its ${name} of ${value} is no positive length`);
}
