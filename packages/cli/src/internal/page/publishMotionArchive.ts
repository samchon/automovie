import type { IMotionArchive } from "./IMotionArchive";

/**
 * A slow worker can return after a newer inspector edit has been published.
 * Reuse the newer URL in that case. Keep a shared result until its last entry changes.
 */
export function publishMotionArchive(
  archives: Map<string, IMotionArchive>,
  addresses: Map<string, readonly [number, string]>,
  entry: string,
  revision: number,
  archive: IMotionArchive,
): string {
  const old: readonly [number, string] | undefined = addresses.get(entry);
  if (old !== undefined && old[0] > revision) return old[1];
  addresses.set(entry, [revision, archive.key]);
  archives.set(archive.key, archive);
  if (old !== undefined && old[1] !== archive.key) {
    for (const [, key] of addresses.values())
      if (key === old[1]) return archive.key;
    archives.delete(old[1]);
  }
  return archive.key;
}
