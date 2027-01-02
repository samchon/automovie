import { createReadStream } from "node:fs";
import { lstat, rename } from "node:fs/promises";

import * as path from "node:path";

import { preparePublicationGuard } from "../publication/preparePublicationGuard";
import { verifyPublicationGuard } from "../publication/verifyPublicationGuard";
import { commitPageArchive } from "./commitPageArchive";
import { withArchiveTicket } from "./withArchiveTicket";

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
  installed?: () => Promise<void>,
): Promise<void> {
  signal.throwIfAborted();
  const guard = await preparePublicationGuard({ parent: path.dirname(file), targets: [file] });
  const info = await lstat(staged, { bigint: true });
  if (!info.isFile()) throw new Error("Expected a staged archive file");
  await commitPageArchive(
    producer,
    () => createReadStream(staged, { signal }),
    Number(info.size),
    reported,
    identity,
    async (): Promise<void> => withArchiveTicket(file, true, async () => {
      signal.throwIfAborted();
      const final = await lstat(staged, { bigint: true });
      if (!final.isFile() || final.dev !== info.dev || final.ino !== info.ino ||
          final.size !== info.size || final.mtimeNs !== info.mtimeNs || final.ctimeNs !== info.ctimeNs)
        throw new Error("The staged archive changed during verification.");
      await verifyPublicationGuard(guard);
      signal.throwIfAborted();
      await rename(staged, file);
      await installed?.();
    }, signal),
  );
}
