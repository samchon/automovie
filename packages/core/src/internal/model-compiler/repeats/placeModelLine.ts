import type { IAutoMovieModelCourseLine } from "@automovie/interface";

import type { IModelCoursePlace } from "./IModelCoursePlace";

/**
 * Place copies along a straight line.
 *
 * The line of `count` copies at a spacing is `spacing * (count - 1)` long and
 * moves by its `align`, as `GridLocations` of build123d `fce780c8c0`
 * (`src/build123d/build_common.py`) does with `to_align_offset`. Copies that
 * share a length are spaced as `space-between` and `space-around` of CSS Box
 * Alignment Level 3 distribute points.
 *
 * @throws {Error} If it states both a length and a spacing or neither, one is
 *   not positive, or a single copy is to stand on both ends.
 */
export function placeModelLine(
  course: IAutoMovieModelCourseLine,
  count: number,
  spacing: number | undefined,
): IModelCoursePlace[] {
  const { along, align, length } = course;
  const around: boolean = course.space === "around";
  if ((length === undefined) === (spacing === undefined))
    throw new Error("a line takes either its length or a spacing");
  const stated: number = length ?? spacing!;
  if (!(stated > 0 && stated < Infinity))
    throw new Error(`its step or length of ${stated} is no positive length`);
  if (length === undefined && course.space !== undefined)
    throw new Error("copies at a spacing share no length");
  if (length !== undefined && count === 1 && !around)
    throw new Error("one copy cannot stand on both ends of its line");
  const step: number =
    length === undefined ? stated : length / (around ? count : count - 1);
  const size: number = length ?? stated * (count - 1);
  const start: number =
    (align === "min" ? 0 : align === "center" ? -size / 2 : -size) +
    (around ? step / 2 : 0);
  return Array.from({ length: count }, (_: unknown, i: number) => ({
    position: { x: 0, y: 0, z: 0, [along]: start + i * step },
    heading: 0,
  }));
}
