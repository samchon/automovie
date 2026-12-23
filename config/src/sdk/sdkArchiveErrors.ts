import { compareSdkArchive } from "#config/internal/surface/compareSdkArchive";

/**
 * Compare the complete source and build trees with actual tar members.
 * Check the package roots separately so an exclusion of the whole tree
 * cannot make two empty inventories agree.
 */
export function sdkArchiveErrors(
  files: readonly string[],
  disk: readonly string[],
  archive: readonly string[],
): string[] {
  return compareSdkArchive(files, disk, archive);
}
