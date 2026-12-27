import type { InstalledFileHash } from "./InstalledFileHash";
import { hashFile } from "./hashFile";

/**
 * Digest a file that must be there, by a hash that knows which files stay the
 * same. A missing file fails with the reason that the file system gives.
 */
export async function hashPresent(
  hash: InstalledFileHash,
  file: string,
): Promise<string> {
  return (await hash(file)) ?? hashFile(file);
}
