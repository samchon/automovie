import type { IAutoMoviePopulationLayoutPath } from "@automovie/interface";

import { DRAWN_DEVIATION } from "../drawn-deviation/DRAWN_DEVIATION";
import type { IPopulationCourse } from "./IPopulationCourse";

/**
 * How many members a course has places for. A course without length has one, and
 * one that the members share has no end of them.
 *
 * The length is the sum of chords that stand off the course by its deviation, so
 * a last member that is short of room by no more than that stands on the end.
 */
export function courseRoom(
  { spacing, along }: Pick<IAutoMoviePopulationLayoutPath, "spacing" | "along">,
  { length, closed }: Pick<IPopulationCourse, "length" | "closed">,
): number {
  if (length === 0) return 1;
  if (spacing === undefined) return Infinity;
  const measured: number =
    ("points" in along ? along.deviation : undefined) ?? DRAWN_DEVIATION;
  const gaps: number = Math.floor((length + measured) / spacing);
  return closed ? Math.max(1, gaps) : gaps + 1;
}
