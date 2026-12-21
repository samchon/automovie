import { inflateSync } from "fflate/browser";

/** Restore wide triangle or sparse morph indices within the archive's allocation budget. */
export function unpackHumanSkinIndices(
  bytes: Uint8Array,
  count: unknown,
  remaining: number,
): Uint32Array {
  if (typeof count !== "number" || !Number.isSafeInteger(count) ||
      count < 1024 || count > remaining)
    throw new Error("Invalid prepared skin index bounds");
  const planes = inflateSync(bytes, { out: new Uint8Array(4 * count + 1) });
  if (planes.length !== 4 * count)
    throw new Error("Invalid prepared skin index length");
  const indices = new Uint32Array(count);
  let previous: number = 0;
  for (let i = 0; i < count; ++i) {
    const delta: number = planes[i]! | (planes[count + i]! << 8) |
      (planes[2 * count + i]! << 16) | (planes[3 * count + i]! << 24);
    previous = (previous + delta) >>> 0;
    indices[i] = previous;
  }
  return indices;
}
