/**
 * Bytes of all number arrays in a value, each object counted once.
 *
 * The encoder writes an object as often as it occurs, so this is the least size that
 * the arrays can take.
 */
export function measureArrays(
  value: unknown,
  seen: Set<object> = new Set(),
): number {
  if (value === null || typeof value !== "object" || seen.has(value)) return 0;
  seen.add(value);
  if (ArrayBuffer.isView(value)) return value.byteLength;
  let bytes: number = 0;
  for (const member of Object.values(value))
    bytes +=
    measureArrays(member, seen);
  return bytes;
}
