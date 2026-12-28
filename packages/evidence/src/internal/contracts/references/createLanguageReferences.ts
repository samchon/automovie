import type { IEvidenceMarkdownReference } from "@wrtnlabs/evidence";

import type { IStory } from "../../manuscript/IStory";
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
  const references: IEvidenceMarkdownReference[] = [];
  for (const duty of layer.duties) {
    if (duty.family !== family) continue;
    const reference = createLocalContractReference({
      story,
      scope: "language",
      file: `${family}/${duty.file}`,
      checklist: family === "principles",
      exclusion: false,
    });
    if (reference) references.push(reference);
  }
  return references;
}
