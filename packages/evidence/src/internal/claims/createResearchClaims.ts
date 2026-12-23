import type { IEvidenceClaim } from "@wrtnlabs/evidence";

import { STORY_CONTRACTS } from "../STORY_CONTRACTS";
import { createEvidenceFiles } from "../manuscript/createEvidenceFiles";
import { RESEARCH_FILES } from "./RESEARCH_FILES";
import { createChecklistReference } from "./createChecklistReference";

/**
 * Creates the claim that holds research studies to the story research
 * principles.
 *
 * Each study in `docs/research/`, apart from its index, answers every item of
 * `contracts/story/principles/research.md` in the reference folder. The
 * citation address, `principles/research.md`, is the same wherever that tree
 * lives. Like the other story layers, the answers live apart from the study, in
 * `docs/evidence/construction/files/research/`, under an H1 naming the study's
 * path, so the study stays a plain synthesis its readers use.
 *
 * @param root Reference root of the checklists, relative to the directory of
 *   `evidence.config.ts` with `/` separators.
 */
export function createResearchClaims(root: string): IEvidenceClaim[] {
  return [
    {
      name: "research studies",
      type: "markdown",
      files: [...RESEARCH_FILES],
      evidenceFiles: createEvidenceFiles("file", ["research/**/*.md"]),
      symbol: "file",
      reference: createChecklistReference(`${root}/${STORY_CONTRACTS}`, [
        "principles/research.md",
      ]),
    },
  ];
}
