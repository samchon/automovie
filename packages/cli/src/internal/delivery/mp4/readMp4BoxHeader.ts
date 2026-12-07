import type { IMp4Box } from "./IMp4Box";

/**
 * Decode one box header given the bytes available after its first byte: a
 * 32-bit size, a 64-bit size when the 32-bit one is 1, or the rest of the
 * parent when it is 0.
 */
export function readMp4BoxHeader(bytes: Buffer, available: number): IMp4Box {
  if (bytes.length < 8) throw new Error("a box header is truncated");
  const type: string = bytes.toString("latin1", 4, 8);
  let length: number = bytes.readUInt32BE(0);
  let start: number = 8;
  if (length === 1) {
    if (bytes.length < 16) throw new Error("a large box header is truncated");
    const large: bigint = bytes.readBigUInt64BE(8);
    if (large > BigInt(Number.MAX_SAFE_INTEGER))
      throw new Error("a box is too large");
    length = Number(large);
    start = 16;
  } else if (length === 0) length = available;
  if (length < start || length > available)
    throw new Error("the " + type + " box overruns its parent");
  return { type, start, end: length };
}
