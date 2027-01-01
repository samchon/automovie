import type { AutoMovieCompiler, IAutoMovieCompilerJobRequest } from "@automovie/compiler";
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";

import type { IStageKeeper } from "./IStageKeeper";
import type { IWorkKinds } from "./IWorkKinds";
import { keepStageResults } from "./keepStageResults";
import { prepareWork } from "./prepareWork";

/**
 * Prepare an archive in this process and report it after the write succeeds.
 *
 * A failure is reported too, with the stage it happened in, and thrown on. Either
 * report says how many bytes of stage results this process kept.
 *
 * @param options.divided Work prepared once per group and answered in order.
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
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) chunks.push(chunk as Buffer);
  // Use a dedicated backing store even for short pipe messages.
  const joined = Buffer.allocUnsafeSlow(chunks.reduce((sum, chunk) => sum + chunk.length, 0));
  let offset = 0;
  for (const chunk of chunks) offset += chunk.copy(joined, offset);
  const text = joined.toString("utf8");
  const textBytes = 2 * text.length;
  const input: { spec: unknown; output: string; stages?: string; whole?: string; mode?: "observe" | "bounded"; limits?: IAutoMovieCompilerJobRequest.ILimits } = JSON.parse(
    text,
  );
  // The trial starts in the entry, after parsing. Keep the pipe buffers
  // only until it has observed their simultaneous ownership.
  const inputBytes = joined.byteLength;
  if (input.limits) chunks.push(joined);
  else chunks.length = 0;
  if (typeof entry !== "function")
    throw new Error(
      "the preparation entry exports no function of that name",
    );

  let trial: IAutoMovieCompilerJobRequest.ITrial | undefined;
  let releaseSpec: (() => void) | undefined;
  let releaseArchive: (() => void) | undefined;
  function beginTrial(create: typeof AutoMovieCompiler.createJobTrial): IAutoMovieCompilerJobRequest.ITrial {
    if (trial) return trial;
    const meter = create(input.limits, input.mode);
    trial = meter;
    const errors: unknown[] = [];
    const releases: (() => void)[] = [];
    try {
      for (const chunk of chunks) releases.push(meter.hold(chunk.buffer));
      releases.push(meter.reserve(textBytes));
      meter.debit("traversed", 2 * inputBytes);
      // Charge the serialized size of the parsed input through the consumer.
      if ((input.spec !== null && typeof input.spec === "object") || typeof input.spec === "string")
        releaseSpec = meter.reserve(inputBytes);
      meter.debit("occurrences");
      meter.checkpoint?.("archive input");
    } catch (error) {
      errors.push(error);
      throw error;
    } finally {
      chunks.length = 0;
      for (const release of releases)
        try {
          release();
        } catch (cause) {
          errors.push(cause);
        }
      if (errors.length === 1) throw errors[0];
      if (errors.length) throw new AggregateError(errors, "Archive input release failed.", { cause: errors[0] });
    }
    return trial;
  }
  function account(): { usage?: IAutoMovieCompilerJobRequest.IUsage } {
    if (!trial) return {};
    const errors: unknown[] = [];
    try {
      trial.sample("rss", process.resourceUsage().maxRSS * 1024);
    } catch (error) {
      errors.push(error);
    }
    for (const release of [releaseArchive, releaseSpec])
      try {
        release?.();
      } catch (error) {
        errors.push(error);
      }
    if (errors.length > 1)
      throw new AggregateError(errors, "Archive accounting failed.", { cause: errors[0] });
    if (errors.length) throw errors[0];
    return { usage: trial.usage() };
  }
  let kept: number = 0;
  const keep: IStageKeeper | undefined =
    input.stages === undefined
      ? undefined
      : keepStageResults({
          folder: input.stages,
          programs,
          ...(input.whole !== undefined && { whole: input.whole }),
          ...(input.limits && { trial: () => trial }),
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
        ...(input.limits && { beginTrial }),
        digest: (payload: Uint8Array): Uint8Array => {
          trial?.debit("operations", payload.byteLength);
          trial?.debit("traversed", payload.byteLength);
          trial?.checkpoint?.("archive digest");
          return createHash("sha256").update(payload).digest();
        },
        ...(process.send && {
          onStage(stage: string): void {
            process.send!({ type: "stage", invocation: input.output, stage });
          },
        }),
        ...(divided && {
          divide(kind: string, shared: unknown) {
            trial?.debit("operations");
            trial?.checkpoint?.("archive division");
            const answer = prepareWork(divided, kind, shared);
            return (items: readonly unknown[]): unknown[] =>
              items.map((item: unknown): unknown => {
                trial?.debit("occurrences");
                trial?.debit("operations");
                trial?.checkpoint?.("archive item");
                return answer(item);
              });
          },
        }),
        ...(keep && { keep: keepNamed }),
      },
    );
    if (trial) {
      releaseArchive = trial.hold(prepared.archive.buffer);
      trial.dispatch("writes");
      trial.debit("traversed", prepared.archive.byteLength);
    }
    trial?.checkpoint?.("archive publication");
    writeFileSync(input.output, prepared.archive);
  } catch (error) {
    const message: string = error instanceof Error
      ? error.message
      : String(error);
    try {
      process.stdout.write(
        `${reportSentinel} ${JSON.stringify({
          failure: stage === undefined ? message : `in ${stage}: ${message}`,
          ...account(),
          ...(kept > 0 && { kept }),
        })}\n`,
      );
    } catch (cause) {
      throw new AggregateError([error, cause], "Archive failure reporting failed.", { cause: error });
    }
    throw error;
  }
  process.stdout.write(
    `${reportSentinel} ${JSON.stringify({
      identity: prepared.identity,
      bytes: prepared.archive.byteLength,
      ...account(),
      ...(kept > 0 && { kept }),
    })}\n`,
  );
}

interface IPageArchiveEntry {
  (
    spec: unknown,
    host: {
      readonly beginTrial?: (create: typeof AutoMovieCompiler.createJobTrial) => IAutoMovieCompilerJobRequest.ITrial;
      readonly digest: (payload: Uint8Array) => Uint8Array;
      readonly onStage?: (stage: string) => void;
      readonly divide?: (kind: string, shared: unknown) => (items: readonly unknown[]) => unknown[];
      readonly keep?: IStageKeeper;
    },
  ):
    | { identity: string; archive: Uint8Array }
    | Promise<{ identity: string; archive: Uint8Array }>;
}
