/*
 * Fold UTF-16 code units through 32bit FNV arithmetic to seed the procedural
 * palette; collisions are allowed and this value does not certify plan or asset
 * identity.
 */
export function soundSeed(value: string): number {
  let hash: number = 0x811c9dc5;
  for (let index: number = 0; index < value.length; ++index) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}
