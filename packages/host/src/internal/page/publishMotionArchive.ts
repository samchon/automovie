import type { IMotionArchive } from "./IMotionArchive";

/**
 * An older request can resolve its path after a newer inspector edit.
 * Reuse the newer URL in that case. Keep a shared result until its last entry changes.
 */
export function publishMotionArchive(
  archives: Map<string, IMotionArchive>,
  addresses: Map<string, readonly [number, string]>,
  entry: string,
  revision: number,
  archive: IMotionArchive,
  owners: Map<string, number>,
): string {
  const old: readonly [number, string] | undefined = addresses.get(entry);
  if (old !== undefined && old[0] > revision) return old[1];
  addresses.set(entry, [revision, archive.key]);
  archives.set(archive.key, archive);
  if (old?.[1] === archive.key) return archive.key;
  owners.set(archive.key, (owners.get(archive.key) ?? 0) + 1);
  if (old !== undefined) {
    const remaining: number = owners.get(old[1])! - 1;
    if (remaining > 0) owners.set(old[1], remaining);
    else {
      owners.delete(old[1]);
      archives.delete(old[1]);
    }
  }
  return archive.key;
}
