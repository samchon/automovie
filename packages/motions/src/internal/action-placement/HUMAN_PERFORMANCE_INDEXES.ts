import type { IHumanPerformanceIndex } from "./IHumanPerformanceIndex";

/** Keep construction indexes private to the exact state object. */
export const HUMAN_PERFORMANCE_INDEXES: WeakMap<object, IHumanPerformanceIndex> = new WeakMap();
