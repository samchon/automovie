import type { IEvidenceClaim } from "@wrtnlabs/evidence";

import { createDiscoveryClaim } from "../claims/narrative/createDiscoveryClaim";
import { createInstructionCoverageClaim } from "../claims/narrative/createInstructionCoverageClaim";
import { createLayerClaims } from "../claims/narrative/createLayerClaims";
import { createOutlineClaims } from "../claims/narrative/createOutlineClaims";
import { createPopulationObligationClaims } from "../claims/narrative/createPopulationObligationClaims";
import { createReviewClaims } from "../claims/narrative/createReviewClaims";
import { BODY_ROOT } from "../manuscript/BODY_ROOT";
import type { IStory } from "../manuscript/IStory";
import type { IStoryLayer } from "../manuscript/IStoryLayer";
import { createEvidenceFiles } from "../manuscript/createEvidenceFiles";
import { applyRequireSatisfied } from "./applyRequireSatisfied";

/**
 * Composes every claim of a story.
 *
 * Each layer contributes the same families of claim, the production's own
 * claims follow, and the reviews come last. A claim whose reference population
 * came back empty selects nothing, so it is dropped rather than left to report
 * an empty target.
 *
 * @param story The resolved layers.
 * @param own The production's own narrative claims, already copied.
 */
export function collectStoryClaims(
  story: IStory,
  own: readonly IEvidenceClaim[],
  requireSatisfied: boolean = false,
): IEvidenceClaim[] {
  const wrap = (list: readonly IEvidenceClaim[]): IEvidenceClaim[] =>
    requireSatisfied ? applyRequireSatisfied(list) : [...list];
  const claims: IEvidenceClaim[] = [
    ...wrap([
      ...story.layers
        .flatMap((layer: IStoryLayer): IEvidenceClaim[] => [
          ...createLayerClaims(story, layer),
          ...createPopulationObligationClaims(story, layer),
          createDiscoveryClaim(story, layer),
        ])
        .filter((claim: IEvidenceClaim): boolean =>
          Array.isArray(claim.reference) ? claim.reference.length > 0 : true,
        ),
      ...story.layers
        .map((layer: IStoryLayer) => createInstructionCoverageClaim(story, layer))
        .filter((claim) => claim !== undefined),
      ...story.layers.flatMap((layer: IStoryLayer): IEvidenceClaim[] =>
        createOutlineClaims(story, layer),
      ),
    ]),
    ...own,
    ...wrap(
      story.layers.flatMap((layer: IStoryLayer): IEvidenceClaim[] =>
        createReviewClaims(story, layer),
      ),
    ),
  ];
  return story.detached
    ? claims.map(
        (claim: IEvidenceClaim): IEvidenceClaim =>
          claim.type === "markdown" &&
          claim.root === BODY_ROOT &&
          claim.evidenceFiles === undefined &&
          (claim.symbol === "file" || claim.symbol === "h2")
            ? {
                ...claim,
                evidenceFiles: createEvidenceFiles(claim.symbol, claim.files),
              }
            : claim,
      )
    : claims;
}
