import type { IEvidenceMarkdownReference } from "@wrtnlabs/evidence";

import type { IStory } from "../../manuscript/IStory";
import type { IStoryDuty } from "../../manuscript/IStoryDuty";
import type { IStoryLayer } from "../../manuscript/IStoryLayer";
import { createLocalContractReference } from "./createLocalContractReference";

/**
 * Select the installed language's checklists beside a layer's shared ones.
 *
 * A language file asks the same respondents as the shared file of its name.
 */
export function createLanguageReferences(
  story: IStory,
  layer: IStoryLayer,
  family: "principles" | "obligations",
): IEvidenceMarkdownReference[] {
  return layer.duties
    .filter((duty: IStoryDuty): boolean => duty.family === family)
    .map((duty: IStoryDuty): IEvidenceMarkdownReference | undefined =>
      createLocalContractReference({
        location: story.location,
        hasContract: story.hasContract,
        scope: "language",
        file: `${family}/${duty.file}`,
        checklist: family === "principles",
        exclusion: false,
      }),
    )
    .filter((reference) => reference !== undefined);
}
