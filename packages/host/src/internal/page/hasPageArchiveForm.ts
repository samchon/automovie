import { open, type FileHandle } from "node:fs/promises";

import type { IPageArchiveProducer } from "./IPageArchiveProducer";

/**
 * Whether a file is an archive of this producer and version, by the header that
 * every archive starts with. The data behind the header is not read.
 *
 * @param size The file's size in bytes.
 * @param version The version its folder is named after, such as `v130`.
 */
export async function hasPageArchiveForm(
  file: string,
  size: number,
  producer: IPageArchiveProducer,
  version: string,
): Promise<boolean> {
  const handle: FileHandle = await open(file, "r");
  try {
    const prefix: Buffer = Buffer.alloc(8);
    if ((await handle.read(prefix, 0, 8, 0)).bytesRead !== 8) return false;
    const length: number = Number(prefix.readBigUInt64LE());
    if (length === 0 || length % 8 !== 0 || length > size - 40) return false;
    const header: Buffer = Buffer.alloc(length);
    if ((await handle.read(header, 0, length, 8)).bytesRead !== length)
      return false;
    let decoded: { __metadata__?: Record<string, unknown> } | null;
    try {
      decoded = JSON.parse(header.toString("utf8"));
    } catch {
      return false;
    }
    const metadata: Record<string, unknown> | undefined = decoded?.__metadata__;
    return (
      metadata?.version === version.slice(1) &&
      typeof metadata.identity === "string" &&
      /^sha256:[0-9a-f]{64}$/u.test(metadata.identity) &&
      (!producer.signed || metadata.producer === producer.name) &&
      producer.fields.every(
        (field: string): boolean => typeof metadata[field] === "string",
      )
    );
  } finally {
    await handle.close();
  }
}
