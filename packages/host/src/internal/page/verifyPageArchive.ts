import { createHash, type Hash } from "node:crypto";

import type { IPageArchiveProducer } from "./IPageArchiveProducer";
import { PAGE_ARCHIVE_BYTES } from "./PAGE_ARCHIVE_BYTES";
import { acceptablePageArchiveSize } from "./acceptablePageArchiveSize";

/**
 * Check the envelope of an archive without retaining its data.
 *
 * The envelope is one for every producer: the length of a JSON header as eight
 * little-endian bytes, the header padded to a multiple of eight, the data and
 * the SHA-256 of all that. The header's `__metadata__` holds the version and
 * the identity, the producer's name when its archives are signed, and the
 * fields its record requires. Whoever reads the data judges it.
 */
export async function verifyPageArchive(
  producer: IPageArchiveProducer,
  read: () => AsyncIterable<Buffer>,
  size: number,
  reported: number,
  key: string,
): Promise<void> {
  function invalid(message: string): Error {
    return Object.assign(new Error(message), { code: "INVALID_ARCHIVE" });
  }

  if (!acceptablePageArchiveSize(size))
    throw invalid(
      `the prepared archive holds ${size} bytes, outside the store's budget of 40 to ${PAGE_ARCHIVE_BYTES} bytes`,
    );
  if (size !== reported) throw invalid("Incorrect archive length");
  const end: number = size - 32;
  const hash: Hash = createHash("sha256");
  const trailer: Buffer = Buffer.alloc(32);
  const prefix: Buffer = Buffer.alloc(8);
  let header: Buffer | undefined;
  let offset: number = 0;
  for await (const chunk of read()) {
    const next: number = offset + chunk.length;
    if (next > size) throw invalid("Incorrect archive length");
    if (offset < 8) {
      chunk.copy(prefix, offset);
      if (next >= 8) {
        const length: number = Number(prefix.readBigUInt64LE());
        if (length === 0 || length > end - 8 || length % 8 !== 0)
          throw invalid("Invalid archive header");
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
  if (offset !== size) throw invalid("Incorrect archive length");
  if (!hash.digest().equals(trailer))
    throw invalid("Damaged archive trailer");
  if (header?.[0] !== 0x7b) throw invalid("Invalid archive header");
  let decoded: Record<string, unknown>;
  try {
    decoded =
      JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(header));
  } catch {
    throw invalid("Invalid archive header");
  }
  const metadata: Record<string, unknown> = decoded.__metadata__ as Record<
    string,
    unknown
  >;
  const [version, digest] = key.split("/");
  if (metadata?.version !== version!.slice(1))
    throw invalid("Incompatible archive version");
  if (metadata.identity !== `sha256:${digest}`)
    throw invalid("Incompatible archive identity");
  if (producer.signed && metadata.producer !== producer.name)
    throw invalid(`The archive does not name its producer, ${producer.name}`);
  for (const field of producer.fields) {
    const text: unknown = metadata[field];
    if (typeof text !== "string" || !text.startsWith("{"))
      throw invalid(`Missing archive metadata: ${field}`);
    try {
      JSON.parse(text);
    } catch {
      throw invalid(`Invalid archive metadata: ${field}`);
    }
  }
}
