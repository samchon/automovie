/** Read the digest at the head of what `writePreparedValue` gave, which names its page file. */
export function readPreparedKey(bytes: Uint8Array): string {
  return Buffer.from(bytes.buffer, bytes.byteOffset, PREPARED_KEY_BYTES).toString(
    "hex",
  );
}

/** Bytes of a SHA-256 digest. */
const PREPARED_KEY_BYTES: number = 32;
