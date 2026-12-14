import type { IHingedSwivelScore } from "./IHingedSwivelScore";

/**
 * Whether a candidate's overshoot is 0: read from its `positive` where it
 * gives one, which agrees with the overshoot, else from the overshoot.
 */
export function isHingedSwivelLegal(scored: IHingedSwivelScore): boolean {
  return scored.positive === undefined
    ? scored.overshoot === 0
    : !scored.positive();
}
