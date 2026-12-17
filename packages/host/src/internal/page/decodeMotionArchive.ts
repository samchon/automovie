import { createHash } from "node:crypto";

/** Validate the job and payload before reporting findings. Borrow the large JSON body. */
export function decodeMotionArchive(
  key: string,
  archive: Buffer,
  write: (text: string) => void,
): Buffer | undefined {
  if (archive.length <= 36) return undefined;
  const offset: number = 36 + archive.readUInt32BE(32);
  if (offset >= archive.length) return undefined;
  const hash: Buffer = createHash("sha256").update(key).update(archive.subarray(32)).digest();
  if (!hash.equals(archive.subarray(0, 32))) return undefined;
  if (offset > 36) write(archive.toString("utf8", 36, offset));
  return archive.subarray(offset);
}
