import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IHumanBodyBox } from "../IHumanBodyBox";

/**
 * The range of taut-tape perimeters of a convex section touching all four
 * sides of a box.
 *
 * @param breadth Box breadth, mm.
 * @param depth Box depth, mm.
 * @returns The rhombus's and the box's perimeters, mm.
 */
export function humanBodyBoxRange(
  breadth: number,
  depth: number,
): IHumanBodyBox.RangeResult {
  return [
    2 * AutoMovieGeometryMath.hypot(breadth, depth),
    2 * (breadth + depth),
  ];
}
