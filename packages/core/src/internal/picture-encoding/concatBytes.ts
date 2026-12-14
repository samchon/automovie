/**
 * Concatenate byte arrays, in order, into one new array.
 */
export function concatBytes(parts: readonly Uint8Array[]): Uint8Array {
  const out: Uint8Array = new Uint8Array(
    parts.reduce((sum: number, p: Uint8Array): number => sum + p.length, 0),
  );
  let at: number = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}
