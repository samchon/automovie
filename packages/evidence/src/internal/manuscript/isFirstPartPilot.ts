import type { AutoMovieEvidenceNarrativeScope } from "../../narrative/AutoMovieEvidenceNarrativeScope";

/**
 * Returns whether the selected narrative population is one pilot slice.
 */
export function isFirstPartPilot(
  scope: AutoMovieEvidenceNarrativeScope,
): boolean {
  return scope.mode === "first-part-pilot";
}
