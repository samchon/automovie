import { hashBytes } from "../file/hashBytes";
import type { IPreparedValue } from "./IPreparedValue";
import { PREPARED_HEAD_BYTES } from "./PREPARED_HEAD_BYTES";
import { readPreparedKey } from "./readPreparedKey";

/**
 * Read the bytes of `writePreparedValue`. Null when they are damaged, have an
 * earlier form or belong to another address. The payload is lent, not copied.
 */
export function readPreparedValue(
  bytes: Uint8Array,
  address: string,
): IPreparedValue | null {
  if (bytes.length < PREPARED_HEAD_BYTES) return null;
  const { buffer, byteOffset, length }: Uint8Array = bytes;
  const view: Buffer = Buffer.from(buffer, byteOffset, length);
  if (readPreparedKey(bytes) !== hashBytes(view.subarray(PREPARED_HEAD_BYTES - 4)))
    return null;
  const start: number =
    PREPARED_HEAD_BYTES + view.readUInt32BE(PREPARED_HEAD_BYTES - 4);
  if (start > length) return null;
  let head: unknown;
  try {
    head = JSON.parse(view.toString("utf8", PREPARED_HEAD_BYTES, start));
  } catch {
    return null;
  }
  if (!Array.isArray(head) || head[0] !== address || !Array.isArray(head[1]) ||
      head[1].some((line: unknown) => typeof line !== "string")) return null;
  return {
    address,
    lines: head[1] as readonly string[],
    payload: bytes.subarray(start),
  };
}
