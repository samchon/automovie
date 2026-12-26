import type { InstalledFileHash } from "../../file/InstalledFileHash";
import { createInstalledFileHash } from "../../file/createInstalledFileHash";
import { readProductionSdkIdentity } from "./readProductionSdkIdentity";

/**
 * Read the present SDK identity as often as its owner asks. Every call runs
 * fresh so post-edit rebuilds are observed immediately, and only files that
 * changed are hashed again. Each linked checkout keeps the one `git ls-tree`
 * listing of its present HEAD and package folders.
 */
export function createProductionSdkReader(
  root: string,
  scope: "production" | "process",
): () => Promise<string> {
  const hash: InstalledFileHash = createInstalledFileHash();
  const trees: Map<string, { readonly key: string; readonly listing: string }> = new Map();
  const readTree = async (
    checkout: string,
    revision: string,
    selected: readonly string[],
    load: () => Promise<string>,
  ): Promise<string> => {
    const key: string = `${revision}\0${selected.join("\0")}`;
    const kept = trees.get(checkout);
    if (kept?.key === key) return kept.listing;
    const listing: string = await load();
    trees.set(checkout, { key, listing });
    return listing;
  };
  return (): Promise<string> =>
    readProductionSdkIdentity(root, scope, hash, readTree);
}
