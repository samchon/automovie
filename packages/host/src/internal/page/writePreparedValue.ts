import { createHash } from "node:crypto";

import type { IPreparedValue } from "./IPreparedValue";
import { PREPARED_HEAD_BYTES } from "./PREPARED_HEAD_BYTES";

/**
 * Write a prepared value as the 32 bytes of the hash of the rest, then the
 * length of its head as a big-endian 32-bit number, the head as JSON and the
 * payload. The payload can be large and is copied once.
 */
export function writePreparedValue(
  { address, lines, payload }: IPreparedValue,
): Uint8Array {
  const head: Buffer = Buffer.from(JSON.stringify([address, lines]));
  const start: number = PREPARED_HEAD_BYTES + head.length;
  const bytes: Buffer = Buffer.allocUnsafeSlow(start + payload.length);
  bytes.writeUInt32BE(head.length, PREPARED_HEAD_BYTES - 4);
  bytes.set(head, PREPARED_HEAD_BYTES);
  bytes.set(payload, start);
  createHash("sha256")
    .update(bytes.subarray(PREPARED_HEAD_BYTES - 4))
    .digest()
    .copy(bytes);
  return bytes;
}
