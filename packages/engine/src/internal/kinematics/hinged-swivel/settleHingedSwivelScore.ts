import type { IHingedSwivelComparisonScore } from "./IHingedSwivelComparisonScore";
import type { IHingedSwivelDeferredScore } from "./IHingedSwivelDeferredScore";
import { isHingedSwivelLegal } from "./isHingedSwivelLegal";

/**
 * Settle the deferred readings of a score where its candidate is made: a
 * legal one's exact deviation and second key are computed here once, and its
 * readers answer them; an illegal one is ranked by its overshoot, so its
 * readers stay deferred. The deviation stays the bound it was.
 */
export function settleHingedSwivelScore(scored: IHingedSwivelComparisonScore): IHingedSwivelDeferredScore {
  if (
    (scored.exact === undefined && scored.tiebreak === undefined) ||
    !isHingedSwivelLegal(scored)
  )
    return { exact: scored.exact, tiebreak: scored.tiebreak };
  const deviation: number | undefined = scored.exact?.();
  const key: number | undefined = scored.tiebreak?.();
  return {
    exact: deviation === undefined ? undefined : (): number => deviation,
    tiebreak: key === undefined ? undefined : (): number => key,
  };
}
