import type { IHingedSwivelComparisonScore } from "./IHingedSwivelComparisonScore";

/**
 * Whether a candidate's overshoot is 0: read from its `positive` where it
 * gives one, which agrees with the overshoot, else from the overshoot.
 */
export function isHingedSwivelLegal(scored: IHingedSwivelComparisonScore): boolean {
  return scored.positive === undefined
    ? scored.overshoot === 0
    : !scored.positive();
}
