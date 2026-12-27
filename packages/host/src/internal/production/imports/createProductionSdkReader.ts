import type { InstalledFileHash } from "../../file/InstalledFileHash";
import { createInstalledFileHash } from "../../file/createInstalledFileHash";
import { readProductionSdkIdentity } from "./readProductionSdkIdentity";

/**
 * Read the present SDK identity as often as its owner asks. Every answer comes from a
 * reading that began after it was asked, so post-edit rebuilds are observed immediately, and
 * only files that changed are hashed again. Calls that arrive while one reads share the
 * next reading. Each linked checkout keeps the one `git ls-tree` listing of its
 * present HEAD and package folders.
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
  /** Ends with the last reading asked for, also when that one fails. */
  let running: Promise<void> = Promise.resolve();
  let next: Promise<string> | undefined;
  return (): Promise<string> => {
    if (next === undefined) {
      next = running.then((): Promise<string> => {
        // From here on it may miss an edit, so who asks now gets the reading behind it.
        next = undefined;
        return readProductionSdkIdentity(root, scope, hash, readTree);
      });
      const end = (): void => undefined;
      running = next.then(end).catch(end);
    }
    return next;
  };
}
