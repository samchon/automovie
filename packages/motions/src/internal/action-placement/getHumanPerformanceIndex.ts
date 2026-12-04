import { HUMAN_PERFORMANCE_INDEXES } from "./HUMAN_PERFORMANCE_INDEXES";
import type { IHumanPerformanceIndex } from "./IHumanPerformanceIndex";

/** Copies and views resolve from the collections they supply. */
export function getHumanPerformanceIndex(
  state: object,
): IHumanPerformanceIndex | undefined {
  return HUMAN_PERFORMANCE_INDEXES.get(state);
}
