import { createHash, type Hash } from "node:crypto";

import { HUMAN_SKIN_ARCHIVE_BYTES } from "./HUMAN_SKIN_ARCHIVE_BYTES";
import { acceptableHumanSkinArchiveSize } from "./acceptableHumanSkinArchiveSize";

/** Check the Human codec envelope without retaining the tensor data. */
export async function verifyHumanSkinArchive(
  read: () => AsyncIterable<Buffer>,
  size: number,
  reported: number,
  key: string,
): Promise<void> {
  function invalid(message: string): Error {
    return Object.assign(new Error(message), { code: "INVALID_SKIN_ARCHIVE" });
  }

  if (!acceptableHumanSkinArchiveSize(size))
    throw invalid(
      `the prepared archive holds ${size} bytes, outside the store's budget of 40 to ${HUMAN_SKIN_ARCHIVE_BYTES} bytes`,
    );
  if (size !== reported) throw invalid("Incorrect skin archive length");
  const end: number = size - 32;
  const hash: Hash = createHash("sha256");
  const trailer: Buffer = Buffer.alloc(32);
  const prefix: Buffer = Buffer.alloc(8);
  let header: Buffer | undefined;
  let offset: number = 0;
  for await (const chunk of read()) {
    const next: number = offset + chunk.length;
    if (next > size) throw invalid("Incorrect skin archive length");
    if (offset < 8) {
      chunk.copy(prefix, offset);
      if (next >= 8) {
        const length: number = Number(prefix.readBigUInt64LE());
        if (length === 0 || length > end - 8 || length % 8 !== 0)
          throw invalid("Invalid skin archive header");
        header = Buffer.alloc(length);
      }
    }
    if (header !== undefined && offset < 8 + header.length)
      chunk.copy(header, Math.max(0, offset - 8), Math.max(0, 8 - offset));
    if (offset < end) hash.update(chunk.subarray(0, end - offset));
    if (next > end)
      chunk.copy(trailer, Math.max(0, offset - end), Math.max(0, end - offset));
    offset = next;
  }
  if (offset !== size) throw invalid("Incorrect skin archive length");
  if (!hash.digest().equals(trailer))
    throw invalid("Damaged skin archive trailer");
  if (header?.[0] !== 0x7b) throw invalid("Invalid skin archive header");
  let decoded: Record<string, unknown>;
  try {
    decoded =
      JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(header));
  } catch {
    throw invalid("Invalid skin archive header");
  }
  const metadata: Record<string, unknown> = decoded.__metadata__ as Record<
    string,
    unknown
  >;
  const [version, digest] = key.split("/");
  if (metadata?.version !== version!.slice(1))
    throw invalid("Incompatible skin archive version");
  if (metadata.identity !== `sha256:${digest}`)
    throw invalid("Incompatible skin archive identity");
  if (typeof metadata.skin !== "string" || !metadata.skin.startsWith("{"))
    throw invalid("Missing skin archive data");
  try {
    JSON.parse(metadata.skin);
  } catch {
    throw invalid("Invalid skin archive data");
  }
}
