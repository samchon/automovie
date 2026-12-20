export interface IFitHingedChainCandidateScoreResult {
  overshoot: number;
  deviation: number;
  exact?: () => number;
  tiebreak?: () => number;
}
