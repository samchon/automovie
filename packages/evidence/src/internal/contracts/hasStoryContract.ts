import path from "node:path";

import type { IStory } from "../manuscript/IStory";
import { createContractDirectory } from "./createContractDirectory";

/**
 * Checks whether an optional checklist exists at its citation address.
 * Parameter contracts: The production and its configured document root.
 * Parameter file: A checklist path relative to `contracts/story`.
 * Returns: Whether the current installation supplies the checklist.
 */
export function hasStoryContract(
  contracts: IStory,
  file: string,
): boolean {
  return contracts.hasContract(
    path.join(createContractDirectory(contracts, "shared"), file),
  );
}
