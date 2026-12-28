import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { isMainThread, workerData } from "node:worker_threads";

import type { IStageKeeper } from "./IStageKeeper";
import type { IWorkKinds } from "./IWorkKinds";
import type { IWorkThreads } from "./IWorkThreads";
import { keepStageResults } from "./keepStageResults";
import { openWorkThreads } from "./openWorkThreads";
import { serveWorkThread } from "./serveWorkThread";

/**
 * Prepare an archive in this process and report it after the write succeeds.
 *
 * A failure is reported too, with the stage it happened in, and thrown on. Either
 * report says how many bytes of stage results this process kept.
 *
 * @param options.divided The entry's work that threads may divide. A thread of
 *   this process runs the same script and answers that work instead.
 * @param options.programs The digest of the program of each stage of the entry,
 *   whose results are kept when the input names a folder.
 */
export async function runPageArchiveChild(
  entry: IPageArchiveEntry,
  reportSentinel: string,
  { divided, programs = {} }: {
    readonly divided?: IWorkKinds;
    readonly programs?: Readonly<Record<string, string>>;
  } = {},
): Promise<void> {
  if (!isMainThread) return serveWorkThread(divided ?? {}, workerData);
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) chunks.push(chunk as Buffer);
  const input: { spec: unknown; output: string; stages?: string } = JSON.parse(
    Buffer.concat(chunks).toString("utf8"),
  );
  if (typeof entry !== "function")
    throw new Error(
      "the preparation entry exports no function of that name",
    );

  // The caller of the threads works too. Half of the machine stays free.
  const threads: IWorkThreads | undefined =
    divided &&
      openWorkThreads(process.argv[1]!, divided, Math.min(LANES, availableParallelism() >> 1) - 1);
  let kept: number = 0;
  const keep: IStageKeeper | undefined =
    input.stages === undefined
      ? undefined
      : keepStageResults({
          folder: input.stages,
          programs,
          wrote: (bytes: number): void => {
            kept += bytes;
          },
        });
  let stage: string | undefined;
  /** Keep a stage, and remember the innermost one that has not finished. */
  function keepNamed<I, O>(name: string, run: (value: I) => O, value: I): O {
    const outer: string | undefined = stage;
    stage = name;
    const result: O = keep!(name, run, value);
    stage = outer;
    return result;
  }
  let prepared: { identity: string; archive: Uint8Array };
  try {
    prepared = await entry(
      input.spec,
      {
        digest: (payload: Uint8Array): Uint8Array =>
          createHash("sha256").update(payload).digest(),
        ...(process.send && {
          onStage(stage: string): void {
            process.send!({ type: "stage", invocation: input.output, stage });
          },
        }),
        ...(threads && { divide: threads.divide }),
        ...(keep && { keep: keepNamed }),
      },
    );
    threads?.close();
    writeFileSync(input.output, prepared.archive);
  } catch (error) {
    const message: string = error instanceof Error
      ? error.message
      : String(error);
    process.stdout.write(
      `${reportSentinel} ${JSON.stringify({
        failure: stage === undefined ? message : `in ${stage}: ${message}`,
        ...(kept > 0 && { kept }),
      })}\n`,
    );
    throw error;
  }
  process.stdout.write(
    `${reportSentinel} ${JSON.stringify({
      identity: prepared.identity,
      bytes: prepared.archive.byteLength,
      ...(kept > 0 && { kept }),
    })}\n`,
  );
}

/** The most threads that one preparation uses, its own included. */
const LANES: number = 4;

interface IPageArchiveEntry {
  (
    spec: unknown,
    host: {
      readonly digest: (payload: Uint8Array) => Uint8Array;
      readonly onStage?: (stage: string) => void;
      readonly divide?: IWorkThreads["divide"];
      readonly keep?: IStageKeeper;
    },
  ):
    | { identity: string; archive: Uint8Array }
    | Promise<{ identity: string; archive: Uint8Array }>;
}
