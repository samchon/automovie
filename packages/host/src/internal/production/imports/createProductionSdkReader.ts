import type { InstalledFileHash } from "../../file/InstalledFileHash";
import { createInstalledFileHash } from "../../file/createInstalledFileHash";
import { readProductionSdkIdentity } from "./readProductionSdkIdentity";

/**
 * Read the present SDK identity as often as its owner asks. Every call sees a
 * rebuilt package, only the files that changed are hashed again, immutable
 * `git ls-tree` listings are cached per `(checkout, HEAD, selected)`, and
 * concurrent reads share one in-flight probe.
 */
export function createProductionSdkReader(
  root: string,
  scope: "production" | "process",
): () => Promise<string> {
  const hash: InstalledFileHash = createInstalledFileHash();
  const lsTreeCache: Map<string, string> = new Map();
  let inFlight: Promise<string> | null = null;
  return (): Promise<string> => {
    if (inFlight !== null) return inFlight;
    const active: Promise<string> = readProductionSdkIdentity(
      root,
      scope,
      hash,
      lsTreeCache,
    ).finally((): void => {
      if (inFlight === active) inFlight = null;
    });
    inFlight = active;
    return active;
  };
}
