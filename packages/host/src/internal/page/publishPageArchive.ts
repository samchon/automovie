import { createReadStream } from "node:fs";
import { lstat, rename } from "node:fs/promises";

import type { IPageArchiveProducer } from "./IPageArchiveProducer";
import { commitPageArchive } from "./commitPageArchive";

/**
 * Move a fully written archive into the store, replacing any previous entry.
 *
 * `rename` within one folder is atomic, so a failed or interrupted write
 * leaves the previous complete archive available. The caller owns cleanup.
 */
export async function publishPageArchive(
  producer: IPageArchiveProducer,
  staged: string,
  file: string,
  key: string,
  reported: number,
  signal: AbortSignal,
): Promise<void> {
  const info = await lstat(staged);
  if (!info.isFile()) throw new Error("Expected a staged archive file");
  await commitPageArchive(
    producer,
    () => createReadStream(staged, { signal }),
    info.size,
    reported,
    key,
    async (): Promise<void> => {
      signal.throwIfAborted();
      await rename(staged, file);
    },
  );
}
