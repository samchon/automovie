import type { IAutoMoviePopulationLayoutPath } from "@automovie/interface";

import type { IPopulationCourse } from "./IPopulationCourse";

/** How far along its course a member stands, metres. */
export function courseDistance(
  { spacing, ends }: Pick<IAutoMoviePopulationLayoutPath, "spacing" | "ends">,
  { length, closed }: Pick<IPopulationCourse, "length" | "closed">,
  slot: number,
  count: number,
): number {
  if (spacing !== undefined) return Math.min(length, slot * spacing);
  const share: number =
    ends !== true
      ? (slot + 0.5) / count
      : closed
        ? slot / count
        : count === 1
          ? 0.5
          : slot / (count - 1);
  return share * length;
}
