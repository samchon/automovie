import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { isMainThread, workerData } from "node:worker_threads";

import type { IWorkKinds } from "./IWorkKinds";
import type { IWorkThreads } from "./IWorkThreads";
import { openWorkThreads } from "./openWorkThreads";
import { serveWorkThread } from "./serveWorkThread";

/**
 * Prepare an archive in this process and report it after the write succeeds.
 *
 * @param divided The entry's work that threads may divide. A thread of this
 *   process runs the same script and answers that work instead.
 */
export async function runHumanSkinChild(
  entry: IPrepareHumanSkinArchiveEntry,
  reportSentinel: string,
  divided?: IWorkKinds,
): Promise<void> {
  if (!isMainThread) return serveWorkThread(divided ?? {}, workerData);
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) chunks.push(chunk as Buffer);
  const input: { spec: unknown; output: string } = JSON.parse(
    Buffer.concat(chunks).toString("utf8"),
  );
  if (typeof entry !== "function")
    throw new Error(
      "the preparation entry exports no prepareHumanSkinArchive function",
    );

  // The caller of the threads works too. Half of the machine stays free.
  const threads: IWorkThreads | undefined =
    divided && openWorkThreads(process.argv[1]!, divided, Math.min(LANES, availableParallelism() >> 1) - 1);
  const prepared: { identity: string; archive: Uint8Array } = await entry(
    input.spec,
    {
      digest: (payload: Uint8Array): Uint8Array =>
        createHash("sha256").update(payload).digest(),
      ...(threads && { divide: threads.divide }),
    },
  );
  threads?.close();
  writeFileSync(input.output, prepared.archive);
  process.stdout.write(
    `${reportSentinel} ${JSON.stringify({
      identity: prepared.identity,
      bytes: prepared.archive.byteLength,
    })}\n`,
  );
}

/** The most threads that one preparation uses, its own included. */
const LANES: number = 4;

interface IPrepareHumanSkinArchiveEntry {
  (
    spec: unknown,
    host: {
      readonly digest: (payload: Uint8Array) => Uint8Array;
      readonly divide?: IWorkThreads["divide"];
    },
  ):
    | { identity: string; archive: Uint8Array }
    | Promise<{ identity: string; archive: Uint8Array }>;
}
