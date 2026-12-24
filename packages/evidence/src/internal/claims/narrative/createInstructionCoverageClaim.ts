import type { IEvidenceClaim } from "@wrtnlabs/evidence";
import fs from "node:fs";
import path from "node:path";

import type { IStory } from "../../manuscript/IStory";
import type { IStoryLayer } from "../../manuscript/IStoryLayer";
import { PACKAGE_DOCS_ROOT } from "../../manuscript/PACKAGE_DOCS_ROOT";
import { locateLayer } from "../../manuscript/locateLayer";

/**
 * Tracks the adoption of the user's instructions in one layer.
 *
 * Each layer that declares it covers the instructions independently, through
 * its own hosts and stage. A layer that selects part of the story may exclude
 * an instruction outside its population. Instructions remain targets only. No
 * instructions folder means no claim.
 */
export function createInstructionCoverageClaim(
  story: IStory,
  layer: IStoryLayer,
): IEvidenceClaim | undefined {
  if (
    layer.instructions === undefined ||
    !fs.existsSync(path.join(story.location, PACKAGE_DOCS_ROOT, "instructions"))
  )
    return undefined;
  return {
    name: `the ${layer.name} canon realizes every user instruction`,
    type: "markdown",
    ...locateLayer(story, layer, layer.files),
    symbol: "h2",
    disabled: layer.stage !== "evidence",
    reference: {
      type: "markdown",
      ...(story.detached
        ? { root: PACKAGE_DOCS_ROOT, files: ["instructions/*.md"] }
        : { files: [`${PACKAGE_DOCS_ROOT}/instructions/**/*.md`] }),
      symbol: "h2",
      noEvidenceExclude: layer.instructions === "every",
    },
  };
}
