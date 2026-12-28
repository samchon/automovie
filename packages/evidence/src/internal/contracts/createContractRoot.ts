import type { IContractLocation } from "../IContractLocation";
import { createReferenceRoot } from "../createReferenceRoot";
import { createContractDirectory } from "./createContractDirectory";

/**
 * Resolves the reference root of the contract tree owning one family.
 *
 * Shared references such as `principles/screenplay.md` start at the reference
 * tree's `contracts/story`. Production-owned `language/...` and `work/...`
 * references start at `docs/contracts`. Each citation works the same way in a
 * workspace and in a standalone production.
 *
 * The same local Markdown bytes are both pre-draft instructions and later
 * evidence targets. Config constructs the graph but owns no document mirror.
 * Resolve the directory on the first lookup. Only an installed contract
 * needs the portable Markdown root.
 */
export function createContractRoot(
  contracts: IContractLocation,
  scope: "shared" | "local",
) {
  const directory = createContractDirectory(contracts, scope);
  const { location } = contracts;
  let root: string | undefined;
  return {
    directory,
    get root(): string {
      return (root ??= createReferenceRoot(location, directory));
    },
  };
}
