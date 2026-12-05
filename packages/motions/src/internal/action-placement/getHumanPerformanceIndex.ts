import { HumanPerformanceState } from "../performance-state/HumanPerformanceState";
import type { IHumanPerformanceIndex } from "./IHumanPerformanceIndex";

/**
 * The index of a constructed performance state, or none for any other view.
 *
 * Only `HumanPerformanceState` keeps its collections and index in step. A
 * spread copy or a structural view may replace `people` or `props`, so it
 * resolves from the collections it supplies instead of the index it copied.
 */
export function getHumanPerformanceIndex(
  state: object,
): IHumanPerformanceIndex | undefined {
  return state instanceof HumanPerformanceState ? state.index : undefined;
}
