import { createHash } from "node:crypto";

/** Prefix the JSON body with a SHA-256 digest and length-delimited UTF-8 findings. */
export function encodeMotionArchive(
  key: string,
  messages: string,
  bytes: Buffer,
): Buffer {
  const text: Buffer = Buffer.from(messages);
  const header: Buffer = Buffer.alloc(4);
  header.writeUInt32BE(text.length);
  const hash: Buffer = createHash("sha256").update(key).update(header).update(text).update(bytes).digest();
  return Buffer.concat([hash, header, text, bytes]);
}
