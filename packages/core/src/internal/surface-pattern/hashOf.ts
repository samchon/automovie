/*
 * Fold an occurrence id into a 32-bit integer with FNV-1a.
 */
export function hashOf(id: string): number {
  let hash: number = 0x811c9dc5;
  for (let index: number = 0; index < id.length; ++index) {
    hash = (hash ^ id.charCodeAt(index)) >>> 0;
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash;
}
