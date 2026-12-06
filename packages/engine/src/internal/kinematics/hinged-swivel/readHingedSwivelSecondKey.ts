import type { IHingedSwivelScore } from "./IHingedSwivelScore";

/**
 * Read the actual second key; an absent reader means the original zero key.
 */
export function readHingedSwivelSecondKey(scored: IHingedSwivelScore): number {
  return scored.tiebreak === undefined ? 0 : scored.tiebreak();
}
