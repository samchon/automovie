import { createHash } from "node:crypto";

/**
 * Give changed bytes of a stored motion the length and the digests that fit them.
 *
 * The places are those of the format: length at 72, digest of the payload at 80,
 * digest of the header at 112, payload from 144 on.
 */
export function sealStored(bytes: Uint8Array): Uint8Array {
  const sealed: Uint8Array = bytes.slice();
  const digest = (begin: number, end: number): Uint8Array => createHash("sha256").update(sealed.subarray(begin, end)).digest();
  new DataView(sealed.buffer).setFloat64(72, sealed.length - 144, true);
  sealed.set(digest(144, sealed.length), 80);
  sealed.set(digest(0, 112), 112);
  return sealed;
}
