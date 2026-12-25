import type { InstalledFileHash } from "../../file/InstalledFileHash";
import { createInstalledFileHash } from "../../file/createInstalledFileHash";
import { readProductionSdkIdentity } from "./readProductionSdkIdentity";

/**
 * Read the present SDK identity as often as its owner asks. Every call sees a
 * rebuilt package, and only the files that changed are hashed again.
 */
export function createProductionSdkReader(
  root: string,
  scope: "production" | "process",
): () => Promise<string> {
  const hash: InstalledFileHash = createInstalledFileHash();
  return (): Promise<string> => readProductionSdkIdentity(root, scope, hash);
}
