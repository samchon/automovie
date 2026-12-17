import type { IHingedSwivelScore } from "./IHingedSwivelScore";

/**
 * Read the exact deviation, or the already exact deviation without a
 * callback.
 */
export function readExactHingedSwivelDeviation(
  scored: IHingedSwivelScore,
): number {
  return scored.exact === undefined ? scored.deviation : scored.exact();
}
