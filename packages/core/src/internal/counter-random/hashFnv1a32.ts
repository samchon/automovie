/**
 * Fold text into an unsigned 32-bit integer by FNV-1a over UTF-16 code units.
 *
 * Collisions are allowed, so the result certifies no plan or asset identity.
 *
 * @param value The text to fold.
 * @returns The unsigned 32-bit hash.
 */
export function hashFnv1a32(value: string): number {
  let hash: number = 0x811c9dc5;
  for (let index: number = 0; index < value.length; ++index) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}
