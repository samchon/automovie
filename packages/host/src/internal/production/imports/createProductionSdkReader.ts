import type { InstalledFileHash } from "../../file/InstalledFileHash";
import { createInstalledFileHash } from "../../file/createInstalledFileHash";
import { readProductionSdkIdentity } from "./readProductionSdkIdentity";

/** Maximum immutable `(checkout, HEAD, selected)` git tree listings kept per reader. */
const MAX_LS_TREE_ENTRIES: number = 64;

/**
 * Read the present SDK identity as often as its owner asks. Every call runs
 * fresh so post-edit rebuilds are observed immediately, only files that changed
 * are hashed again, and immutable `git ls-tree` listings are bounded and cached
 * inside this reader per `(checkout, HEAD, selected)`.
 */
export function createProductionSdkReader(
  root: string,
  scope: "production" | "process",
): () => Promise<string> {
  const hash: InstalledFileHash = createInstalledFileHash();
  const trees: Map<string, string> = new Map();
  const readTree = async (
    checkout: string,
    revision: string,
    selected: readonly string[],
    load: () => Promise<string>,
  ): Promise<string> => {
    const key: string = `${checkout}\0${revision}\0${selected.join("\0")}`;
    const cached: string | undefined = trees.get(key);
    if (cached !== undefined) return cached;
    const loaded: string = await load();
    if (!trees.has(key) && trees.size >= MAX_LS_TREE_ENTRIES) {
      const oldest: string | undefined = trees.keys().next().value;
      if (oldest !== undefined) trees.delete(oldest);
    }
    trees.set(key, loaded);
    return loaded;
  };
  return (): Promise<string> =>
    readProductionSdkIdentity(root, scope, hash, readTree);
}
