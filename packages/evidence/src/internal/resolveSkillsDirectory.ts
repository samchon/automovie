import path from "node:path";

import type { IContractLocation } from "./IContractLocation";
import { PACKAGE_DOCS_ROOT } from "./manuscript/PACKAGE_DOCS_ROOT";

/**
 * Resolve the reference directory against the production location, independent
 * of the process working directory. The production supplies its own files.
 */
export function resolveSkillsDirectory(contracts: IContractLocation): string {
  if (contracts.skills === undefined)
    return path.join(contracts.location, PACKAGE_DOCS_ROOT);
  return path.resolve(contracts.location, contracts.skills);
}
