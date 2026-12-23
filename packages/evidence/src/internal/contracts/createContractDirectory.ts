import path from "node:path";

import type { IContractLocation } from "../IContractLocation";
import { PRODUCTION_CONTRACTS } from "../PRODUCTION_CONTRACTS";
import { STORY_CONTRACTS } from "../STORY_CONTRACTS";
import { resolveSkillsDirectory } from "../resolveSkillsDirectory";

/**
 * Resolves the absolute contract tree that owns one contract family.
 *
 * Shared files resolve under `contracts/story` in the reference directory.
 * Local work and language files always resolve under `docs/contracts`.
 * Parameter contracts: The production location and optional shared tree; read, not
 * retained.
 * Parameter scope: The contract family whose owner is wanted.
 * Returns: The absolute tree holding that family's folder; the family folder is
 * not appended.
 */
export function createContractDirectory(
  contracts: IContractLocation,
  scope: "shared" | "language" | "work",
): string {
  return scope === "shared"
    ? path.join(
        resolveSkillsDirectory(contracts),
        ...STORY_CONTRACTS.split("/"),
      )
    : path.join(contracts.location, ...PRODUCTION_CONTRACTS.split("/"));
}
