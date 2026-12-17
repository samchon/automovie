import { inflateSync } from "fflate/browser";

/** Restore the exact binary32 words, rejecting both short and long streams. */
export function unpackHumanSkinPositions(
  bytes: Uint8Array,
  count: unknown,
): Float32Array {
  if (typeof count !== "number" || !Number.isSafeInteger(count) || count < 1024 ||
      count % 3 !== 0 || count > 2 * bytes.length)
    throw new Error("Invalid prepared skin position bounds");
  // An extra byte detects a stream that fills a fixed destination and overflows it.
  const planes = inflateSync(bytes, { out: new Uint8Array(4 * count + 1) });
  if (planes.length !== 4 * count)
    throw new Error("Invalid prepared skin position length");
  const out = new Float32Array(count);
  const words = new Uint32Array(out.buffer);
  for (let i = 0; i < count; ++i)
    words[i] = planes[i]! | (planes[count + i]! << 8) |
      (planes[2 * count + i]! << 16) | (planes[3 * count + i]! << 24);
  return out;
}
