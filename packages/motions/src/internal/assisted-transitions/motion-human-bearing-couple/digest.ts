/**
 * A 32-bit FNV-1a digest of a text as eight lowercase hex digits.
 */
export function digest(text: string): string {
  let hash: number = 0x811c9dc5;
  for (let i: number = 0; i < text.length; ++i) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}
