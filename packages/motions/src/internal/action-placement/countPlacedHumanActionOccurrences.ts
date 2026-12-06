import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";

import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";

/** Count the primary and riding occurrences of an action placed for a person. */
export function countPlacedHumanActionOccurrences(
  state: Pick<IHumanPerformanceState, "index">,
  person: IAutoMovieMotionHumanSegment.IPerson,
  id: string,
): number {
  return state.index.actions.get(person)?.occurrences.get(id) ?? 0;
}
