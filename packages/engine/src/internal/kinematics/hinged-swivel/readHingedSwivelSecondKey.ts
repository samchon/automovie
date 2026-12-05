import type { IHingedSwivelComparisonScore } from "./IHingedSwivelComparisonScore";

/**
 * Read the actual second key; an absent reader means the original zero key.
 */
export function readHingedSwivelSecondKey(scored: IHingedSwivelComparisonScore): number {
  return scored.tiebreak === undefined ? 0 : scored.tiebreak();
}
