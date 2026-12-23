import type { ISdkManifest } from "../internal/surface/ISdkManifest";
import { compareSdkArchive } from "../internal/surface/compareSdkArchive.ts";

/**
 * Compare the complete source and build trees with actual tar members.
 * Check the package roots separately so an exclusion of the whole tree
 * cannot make two empty inventories agree.
 */
export function sdkArchiveErrors(
  manifest: ISdkManifest,
  disk: readonly string[],
  archive: readonly string[],
): string[] {
  return compareSdkArchive(manifest, disk, archive);
}
