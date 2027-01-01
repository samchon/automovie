export interface IEvidenceClassification {
  readonly expectedOwners: string[];
  readonly entryOwners: string[];
  readonly missingOwners: string[];
  readonly extraOwners: string[];
  readonly sanctionedEntryExclusions: string[];
  readonly unknownOwners: string[];
  readonly missingMirrors: string[];
  readonly duplicateMirrors: string[];
  readonly mirrorPathMismatches: string[];
  readonly missingAnswers: string[];
  readonly duplicateAnswers: string[];
  readonly malformedAnswers: string[];
  readonly falseAnswers: string[];
  readonly trueAnswers: string[];
  readonly unknownAnswers: string[];
  readonly forbiddenExclusions: string[];
  readonly unboundHosts: string[];
  readonly unmatchedTargets: string[];
  readonly missingClauses: string[];
  readonly extraClauses: string[];
  readonly inactiveClaims: string[];
  readonly edgeProblems: string[];
}

/** Complete result of one reconciliation pass. */
