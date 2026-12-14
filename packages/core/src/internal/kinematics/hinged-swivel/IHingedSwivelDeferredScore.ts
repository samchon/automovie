/**
 * The deferred readings of a candidate.
 */
export interface IHingedSwivelDeferredScore {
  /**
   * The exact deviation, or undefined where the deviation is exact.
   */
  exact: (() => number) | undefined;

  /**
   * The second key, or undefined where there is none.
   */
  tiebreak: (() => number) | undefined;
}
