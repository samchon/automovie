import type { IHingedSwivelComparisonScore } from "./IHingedSwivelComparisonScore";

/**
 * Read the exact deviation, or the already exact deviation without a
 * callback.
 */
export function readExactHingedSwivelDeviation(scored: IHingedSwivelComparisonScore): number {
  return scored.exact === undefined ? scored.deviation : scored.exact();
}
