import type { IAutoMovieMotionHumanPerformanceState } from "@automovie/interface";

import { HUMAN_PERFORMANCE_INDEXES } from "./HUMAN_PERFORMANCE_INDEXES";
import type { IHumanPerformanceIndex } from "./IHumanPerformanceIndex";

/** Bind the owned collections to the constructed state before placement. */
export function bindHumanPerformanceIndex(
  state: IAutoMovieMotionHumanPerformanceState,
): IHumanPerformanceIndex {
  const index: IHumanPerformanceIndex = {
    people: new Map(),
    props: new Map(),
    anchors: new Map(),
    actions: new Map(),
  };
  HUMAN_PERFORMANCE_INDEXES.set(state, index);
  return index;
}
