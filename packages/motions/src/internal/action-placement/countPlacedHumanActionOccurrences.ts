import type { IAutoMovieMotionHumanPerformanceState, IAutoMovieMotionHumanSegment } from "@automovie/interface";

import type { IHumanPerformanceIndex } from "./IHumanPerformanceIndex";
import { getHumanPerformanceIndex } from "./getHumanPerformanceIndex";

/** Count primary and riding occurrences visible to one state. */
export function countPlacedHumanActionOccurrences(
  state: IAutoMovieMotionHumanPerformanceState,
  person: IAutoMovieMotionHumanSegment.IPerson,
  id: string,
): number {
  const index: IHumanPerformanceIndex | undefined =
    getHumanPerformanceIndex(state);
  if (index !== undefined)
    return index.actions.get(person)?.occurrences.get(id) ?? 0;
  let count: number = 0;
  for (const segment of person.segments) if (segment.id === id) ++count;
  for (const overlay of person.overlays) if (overlay.id === id) ++count;
  return count;
}
