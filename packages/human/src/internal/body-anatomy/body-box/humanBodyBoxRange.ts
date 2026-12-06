import type { IAutoMovieHumanBodyBox } from "@automovie/interface";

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
): IAutoMovieHumanBodyBox.RangeResult {
  return [2 * Math.hypot(breadth, depth), 2 * (breadth + depth)];
}
