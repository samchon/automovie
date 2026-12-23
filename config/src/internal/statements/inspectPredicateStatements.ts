import type {
  IEvidenceCheckAnalysis,
  IEvidenceGraphClaim,
  IEvidenceGraphClaimResult,
} from "@wrtnlabs/evidence";

import { inspectClaimStatements } from "./inspectClaimStatements.ts";

/**
 * Finds the predicate statements that the Evidence checker accepts but the
 * package's statement policy refuses.
 *
 * `evidence.config.ts` makes every public function of each active claim answer
 * every selected contract clause through separate statement documents. The
 * checker proves selected-clause coverage, cardinality and refused exclusions.
 * It pools native JSDoc tags with separate documents, so it cannot see:
 *
 * - a statement written in the source instead of a predicate document;
 * - a statement that represents several functions;
 * - a statement that cites its own function instead of a contract clause;
 * - one text repeated for two statements.
 *
 * This inspection adds those rules across every active claim. Problems follow
 * that order, each group sorted by file. An analysis without an active claim
 * that selects functions reports that alone.
 *
 * @param analysis Analysis of the package's `evidence.config.ts`.
 * @param root Package root, as a long path, for the relative paths in the messages.
 * @param texts Prose owners shared across packages to detect duplicate statements.
 * @returns Problems in that order; empty when the policy holds.
 */
export function inspectPredicateStatements(
  analysis: IEvidenceCheckAnalysis,
  root: string,
  texts: Map<string, string> = new Map(),
): string[] {
  if (analysis.graphInput.claims.length === 0)
    return ["evidence.config.ts selects no public function, so no statement can be judged."];
  const problems: string[] = [];
  let active: boolean = false;
  for (let index: number = 0; index < analysis.graphInput.claims.length; ++index) {
    const claim: IEvidenceGraphClaim = analysis.graphInput.claims[index]!;
    const claimIndex: number = claim.index ?? index;
    const result: IEvidenceGraphClaimResult | undefined =
      analysis.graph.claims.find((candidate: IEvidenceGraphClaimResult): boolean => candidate.claim === claimIndex) ??
      analysis.graph.claims[index];
    if (result === undefined || !result.active || claim.unitIds.length === 0) continue;
    active = true;
    inspectClaimStatements(claim, result, root, texts, problems);
  }
  if (!active) return ["evidence.config.ts selects no public function, so no statement can be judged."];
  return problems;
}
