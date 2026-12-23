import type {
  IEvidenceClaim,
  IEvidenceMarkdownReference,
} from "@wrtnlabs/evidence";

import { createDutyReference } from "../../contracts/references/createDutyReference";
import { createLanguageReferences } from "../../contracts/references/createLanguageReferences";
import type { IStory } from "../../manuscript/IStory";
import type { IStoryDuty } from "../../manuscript/IStoryDuty";
import type { IStoryLayer } from "../../manuscript/IStoryLayer";
import { locateLayer } from "../../manuscript/locateLayer";

/**
 * Creates the population obligation claims for a complete layer.
 *
 * An obligation asks one question about the whole layer, so the layer's own
 * authored documents answer it once, at file level. Each item has exactly one
 * answering document. An obligation is never a per-H2 checklist, because
 * repeating a population question on every unit turns one comparison into a
 * restatement per unit.
 */
export function createPopulationObligationClaims(
  story: IStory,
  layer: IStoryLayer,
): IEvidenceClaim[] {
  return [
    ...layer.duties
      .filter((duty: IStoryDuty): boolean => duty.family === "obligations")
      .map((duty: IStoryDuty) => createDutyReference(story, duty))
      .filter((reference) => reference !== undefined),
    ...createLanguageReferences(story.location, layer, "obligations"),
  ].map(
    (reference: IEvidenceMarkdownReference): IEvidenceClaim => ({
      name: `${layer.name} documents answer each ${reference.files[0]} item once`,
      type: "markdown",
      ...locateLayer(story, layer, layer.files),
      symbol: "file",
      disabled: layer.stage !== "evidence",
      reference: { ...reference, uniqueEvidence: true },
    }),
  );
}
