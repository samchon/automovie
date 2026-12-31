import { createReadStream } from "node:fs";
import { lstat, rename } from "node:fs/promises";

import { commitPageArchive } from "./commitPageArchive";

/**
 * Move a fully written archive into the store, replacing any previous entry.
 *
 * `rename` within one folder is atomic, so a failed or interrupted write
 * leaves the previous complete archive available. The caller owns cleanup.
 */
export async function publishPageArchive(
  producer: string,
  staged: string,
  file: string,
  identity: string,
  reported: number,
  signal: AbortSignal,
): Promise<void> {
  signal.throwIfAborted();
  const info = await lstat(staged, { bigint: true });
  if (!info.isFile()) throw new Error("Expected a staged archive file");
  await commitPageArchive(
    producer,
    () => createReadStream(staged, { signal }),
    Number(info.size),
    reported,
    identity,
    async (): Promise<void> => {
      signal.throwIfAborted();
      const final = await lstat(staged, { bigint: true });
      if (!final.isFile() || final.dev !== info.dev || final.ino !== info.ino ||
          final.size !== info.size || final.mtimeNs !== info.mtimeNs || final.ctimeNs !== info.ctimeNs)
        throw new Error("The staged archive changed during verification.");
      signal.throwIfAborted();
      await rename(staged, file);
    },
  );
}
