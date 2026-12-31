import fs from "node:fs";
import path from "node:path";

import { PRODUCTION_CONTRACTS } from "./PRODUCTION_CONTRACTS";
import { SKILLS_ROOT } from "./SKILLS_ROOT";
import { STORY_CONTRACTS } from "./STORY_CONTRACTS";

/**
 * Refuses a production that still keeps its own contracts in the retired tree.
 *
 * A production's `work` and `language` contracts moved from
 * `.agents/skills/contracts/story/{work,language}` to
 * `docs/contracts/{work,language}`, and default contract resolution moved from
 * `.agents/skills` to `docs`. Their duties are admitted only when their files
 * exist where they now belong, so a production left in the old layout would
 * silently lose duties or checklists instead of failing. Any legacy directory
 * under the default layout therefore stops configuration, and the error names
 * each one with its new home. Nothing is read from the old location.
 * Parameter location: Absolute production directory; read, not retained.
 * Parameter skills: Explicit contract root when the production opts out of the
 * default `docs` tree.
 * Error naming every legacy directory found and where it moves.
 */
export function assertProductionContractLayout(
  location: string,
  skills?: string,
): void {
  const moves: string[] = [];
  const skillsRoot = path.join(location, SKILLS_ROOT);
  const legacyStory = path.join(skillsRoot, STORY_CONTRACTS);
  const hasStory = fs.existsSync(legacyStory);
  if (hasStory)
    for (const family of ["work", "language"])
      if (fs.existsSync(path.join(legacyStory, family)))
        moves.push(
          `${SKILLS_ROOT}/${STORY_CONTRACTS}/${family} -> ${PRODUCTION_CONTRACTS}/${family}`,
        );
  if (skills === undefined) {
    const legacyDevelopment = path.join(skillsRoot, "contracts", "development");
    if (fs.existsSync(legacyDevelopment))
      moves.push(
        `${SKILLS_ROOT}/contracts/development -> ${PRODUCTION_CONTRACTS}/development`,
      );
    if (
      hasStory &&
      fs
        .readdirSync(legacyStory)
        .some(
          (entry: string): boolean => entry !== "work" && entry !== "language",
        )
    )
      moves.push(
        `${SKILLS_ROOT}/${STORY_CONTRACTS} -> ${PRODUCTION_CONTRACTS}/story`,
      );
  }
  if (moves.length !== 0)
    throw new Error(
      `Production-owned contracts moved to ${PRODUCTION_CONTRACTS}; move ${moves.join(", ")} under ${location}.`,
    );
}
