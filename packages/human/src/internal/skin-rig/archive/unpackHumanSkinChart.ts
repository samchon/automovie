import { inflateSync } from "fflate/browser";

/** Restore a single chart into storage no larger than the verified tensor payload. */
export function unpackHumanSkinChart(
  bytes: Uint8Array,
  count: unknown,
  payloadBytes: number,
): Float64Array {
  if (typeof count !== "number" || !Number.isSafeInteger(count) || count < 3 * 32768 ||
      count % 3 !== 0 || count > payloadBytes / 8)
    throw new Error("Invalid prepared skin chart bounds");
  const raw = inflateSync(bytes, { out: new Uint8Array(8 * count + 1) });
  if (raw.byteLength !== 8 * count)
    throw new Error("Invalid prepared skin chart length");
  const view = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
  const result = new Float64Array(count);
  for (let i = 0; i < count; ++i) result[i] = view.getFloat64(8 * i, true);
  return result;
}
