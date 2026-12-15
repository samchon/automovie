/** A saved closed loop or open report fit. */
export interface IAutoMovieRecoverySourcePortReferenceCurve {
  /** Saved closed loop or open report fit address. */
  kind: "closed" | "open";

  /** Original saved section index containing this closed or open curve. */
  section: number;

  /** Index in the indicated closed or open output curve population. */
  curve: number;
}
