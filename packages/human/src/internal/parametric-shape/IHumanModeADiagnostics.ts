/** Mutable per-call work counters accumulated inside `prepareHumanModeAEvaluator.evaluate`. */
export interface IHumanModeADiagnostics {
  ownersEvaluated: number;
  ownersVerbatim: number;
  stationsEvaluated: number;
}
