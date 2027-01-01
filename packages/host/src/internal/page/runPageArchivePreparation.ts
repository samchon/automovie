import { AutoMovieGeometrySha256DigestPattern } from "@automovie/geometry";
import { spawn, type ChildProcess } from "node:child_process";
import { randomUUID } from "node:crypto";
import { addAbortListener } from "node:events";
import { mkdir, rm, writeFile } from "node:fs/promises";
import * as path from "node:path";

import type { IPageArchiveOutcome } from "./IPageArchiveOutcome";
import type { IPageArchivePreparationProps } from "./IPageArchivePreparationProps";
import { PAGE_ARCHIVE_REPORT } from "./PAGE_ARCHIVE_REPORT";
import { abortedPageArchivePreparation } from "./abortedPageArchivePreparation";
import { bundlePageArchivePreparation } from "./bundlePageArchivePreparation";
import { measureArchiveInput } from "./measureArchiveInput";

/**
 * Prepare one archive in a child process, outside the CLI host.
 *
 * The entry is bundled for a plain `node` child by the production's own
 * esbuild, so cold preparation never executes in Chromium: the archive
 * plugin ships only the preparation input on stdin, and the child writes the
 * archive to the staging file before reporting its identity on stdout. A
 * failure in the child leaves the store untouched.
 *
 * With a folder for stages, a stage of the entry whose own code and input are
 * those of an earlier preparation gives that result again.
 */
export async function runPageArchivePreparation(
  props: IPageArchivePreparationProps,
): Promise<IPageArchiveOutcome> {
  if (props.signal?.aborted) return abortedPageArchivePreparation();
  await mkdir(path.dirname(props.output), { recursive: true });
  if (props.signal?.aborted) return abortedPageArchivePreparation();
  if (props.scriptFile !== undefined) return await run(props, props.scriptFile);
  const bundle: string = path.join(
    path.dirname(props.output),
    `prepare-${process.pid}-${randomUUID()}.cjs`,
  );
  let text: string;
  const resolvedRoot: string = path.resolve(props.root);
  const entryFile: string = path.resolve(resolvedRoot, props.entry);
  try {
    text = props.script ??
      await bundlePageArchivePreparation(props.esbuild, resolvedRoot, entryFile, PAGE_ARCHIVE_REPORT);
  } catch (error) {
    return { success: false, type: "build", message: messageOf(error) };
  }
  if (props.signal?.aborted) return abortedPageArchivePreparation();
  try {
    await writeFile(bundle, text);
    if (props.signal?.aborted) return abortedPageArchivePreparation();
    return await run(props, bundle);
  } finally {
    await rm(bundle, { force: true });
  }
}

/** Spawn the bundled child and decode its terminal report. */
async function run(
  props: IPageArchivePreparationProps,
  bundle: string,
): Promise<IPageArchiveOutcome> {
  if (!props.trial) return execute(props, bundle);
  props.trial.debit("operations");
  const usage = props.trial.usage();
  // Pipe traffic is unknown until close. Split the shared allowances evenly.
  const child = props.trial.beginChild({
    live: Math.max(0, Math.floor((usage.limits.live - usage.live) / 2)),
    traversed: Math.max(0, Math.floor((usage.limits.traversed - usage.spent.traversed) / 2)),
  });
  let finished = false;
  let result: IPageArchiveOutcome | undefined;
  const failures: unknown[] = [];
  function finish(value: unknown): void {
    if (finished) return;
    finished = true;
    child.finish(value);
  }
  try {
    result = await execute(props, bundle, {
      limits: child.limits,
      mode: child.mode ?? (props.trial.checkpoint ? "bounded" : "observe"),
      finish,
    });
  } catch (cause) {
    failures.push(cause);
  }
  try {
    finish(undefined);
  } catch (error) {
    failures.push(error);
  }
  if (failures.length > 1)
    throw new AggregateError(failures, "Child settlement failed.", { cause: failures[0] });
  if (failures.length) throw failures[0];
  return result!;
}

async function execute(
  props: IPageArchivePreparationProps,
  bundle: string,
  account?: ReturnType<NonNullable<IPageArchivePreparationProps["trial"]>["beginChild"]>,
): Promise<IPageArchiveOutcome> {
  // The child may hold the whole archive in memory; cap its heap at the memory
  // free when it starts, falling back to Node's default below 512 MiB so a
  // tight environment does not crash V8 on startup.
  const freeMiB: number = Math.floor(process.availableMemory() / (1024 * 1024));
  const childArgs: string[] =
    freeMiB >= 512 ? [`--max-old-space-size=${freeMiB}`, bundle] : [bundle];
  // Encode before spawning so an unserializable input cannot orphan a child.
  const request = {
    spec: props.spec,
    output: props.output,
    stages: props.stages?.folder,
    whole: props.stages?.whole,
    ...(account && { limits: account.limits, mode: account.mode }),
  };
  if (props.signal?.aborted) return abortedPageArchivePreparation();
  const trial = props.trial;
  if (!trial) return communicate(props, childArgs, JSON.stringify(request));
  const output: (() => void)[] = [];
  let result: IPageArchiveOutcome | undefined;
  const failures: unknown[] = [];
  try {
    // A bounded child holds the pipe chunks, joined copy, decoded text
    // and the serialized-size estimate of the parsed request together.
    const measured = account?.mode === "bounded"
      ? measureArchiveInput(request, Math.floor(Math.min(account.limits.live / 3, account.limits.traversed / 2)))
      : undefined;
    if (measured && account) {
      if (3 * measured.bytes + 2 * measured.units > account.limits.live)
        throw new RangeError("The archive input exceeds the child allowance.");
      output.push(trial.reserve(measured.bytes + 2 * measured.units));
    }
    const input = JSON.stringify(request);
    const size = Buffer.byteLength(input);
    if (!measured) output.push(trial.reserve(size + 2 * input.length));
    else if (size !== measured.bytes || input.length !== measured.units)
      throw new Error("The measured archive input changed during encoding.");
    trial.debit("traversed", size);
    trial.checkpoint?.("archive preparation");
    result = props.signal?.aborted
      ? abortedPageArchivePreparation()
      : await communicate(props, childArgs, input, account, output);
  } catch (cause) {
    failures.push(cause);
  }
  for (const release of output)
    try {
      release();
    } catch (error) {
      failures.push(error);
    }
  if (failures.length === 1) throw failures[0];
  if (failures.length > 1)
    throw new AggregateError(failures, "Archive pipe release failed.", { cause: failures[0] });
  return result!;
}

async function communicate(
  props: IPageArchivePreparationProps,
  childArgs: string[],
  input: string,
  account?: ReturnType<NonNullable<IPageArchivePreparationProps["trial"]>["beginChild"]>,
  output?: (() => void)[],
): Promise<IPageArchiveOutcome> {
  const { trial } = props;
  const child: ChildProcess = spawn(process.execPath, childArgs, {
    stdio: props.onStage === undefined
      ? ["pipe", "pipe", "pipe"]
      : ["pipe", "pipe", "pipe", "ipc"],
  });
  const forward: (chunk: string) => void =
    props.stderr ??
    ((chunk: string): void => {
      process.stderr.write(chunk);
    });
  return await new Promise<IPageArchiveOutcome>(
    (resolve, reject): void => {
      let failure: IPageArchiveOutcome | undefined;
      const cleanup: unknown[] = [];
      const stop = (reason: IPageArchiveOutcome): void => {
        if (failure !== undefined) return;
        failure = reason;
        // A descendant can keep inherited pipes open after the child exits.
        for (const action of [
          () => {
            if (child.exitCode === null && child.signalCode === null && child.pid !== undefined)
              child.kill("SIGKILL");
          },
          () => child.stdin!.destroy(),
          () => child.stdout!.destroy(),
          () => child.stderr!.destroy(),
        ])
          try {
            action();
          } catch (cause) {
            cleanup.push(cause);
          }
      };
      const fail = (error: unknown): void => stop({
        success: false,
        type: "run",
        stage: "spawn",
        message: `preparation process failed: ${messageOf(error)}`,
      });
      const timer: NodeJS.Timeout = setTimeout((): void => stop({
        success: false,
        type: "run",
        stage: "timeout",
        message: `preparation budget of ${props.timeoutMs} ms expired`,
      }), props.timeoutMs);
      const listener: Disposable | undefined = props.signal === undefined
        ? undefined
        : addAbortListener(props.signal, (): void => stop(abortedPageArchivePreparation()));
      const stdout: string[] = [];
      let units = 0;
      // The unique staging path identifies this invocation even on replacement.
      // @reference [workerpool](https://github.com/josdejong/workerpool/blob/17dbcc88b87cb266d99953d91f7bc8898dce0b73/src/WorkerHandler.js#L266-L284) routes events to their pending task separately from its logs.
      child.on("message", (message: unknown): void => {
        if (failure !== undefined || typeof message !== "object" || message === null ||
            !("type" in message) || message.type !== "stage" ||
            !("invocation" in message) || message.invocation !== props.output ||
            !("stage" in message) || typeof message.stage !== "string" || message.stage === "") return;
        try {
          props.onStage?.(message.stage);
        } catch (error) {
          fail(error);
        }
      });
      child.on("error", fail);
      child.stdout!.on("error", fail);
      child.stderr!.on("error", fail);
      child.stderr!.setEncoding("utf8");
      child.stderr!.on("data", (chunk: string): void => {
        try {
          trial?.debit("traversed", Buffer.byteLength(chunk));
          trial?.checkpoint?.("archive diagnostics");
          forward(chunk);
        } catch (error) {
          fail(error);
        }
      });
      child.stdout!.setEncoding("utf8");
      child.stdout!.on("data", (chunk: string): void => {
        if (failure !== undefined) return;
        try {
          if (trial && output) {
            trial.debit("traversed", Buffer.byteLength(chunk));
            // Allow two bytes per retained UTF-16 code unit through report parsing.
            output.push(trial.reserve(2 * chunk.length));
          }
          units += chunk.length;
          stdout.push(chunk);
        } catch (error) {
          fail(error);
        }
      });
      child.once(
        "close",
        (code: number | null, signal: NodeJS.Signals | null): void => {
          try {
            clearTimeout(timer);
            try {
              listener?.[Symbol.dispose]();
            } catch (cause) {
              cleanup.push(cause);
            }
            // Keep chunks and any joined text live through the parse. A failed
            // reservation still reaches finish(undefined) in the outer finally.
            const retain = (bytes: number): void => {
              if (trial && output)
                output.push(trial.reserve(bytes, failure ? "cleanup" : "allocation"));
            };
            if (stdout.length > 1) retain(2 * units);
            const told = readReport(stdout.length === 1 ? stdout[0]! : stdout.join(""), retain);
            if (account) {
              const usage = typeof told === "string" ? undefined : told.usage;
              // A signal or a broken pipe can interrupt a child after its last report.
              const interrupted = failure !== undefined || signal !== null || code === null;
              try {
                account.finish(interrupted && usage && typeof usage === "object"
                  ? { ...usage, incomplete: true }
                  : usage);
              } catch (cause) {
                cleanup.push(cause);
              }
            }
            if (props.stages !== undefined) {
              // A child that ended without a report may have kept any number.
              const kept: unknown = typeof told === "string" ? Infinity : told.kept;
              if (typeof kept === "number" && kept > 0) props.stages.wrote(kept);
            }
            if (cleanup.length === 1 && !failure) reject(cleanup[0]);
            else if (cleanup.length)
              reject(new AggregateError(failure ? [failure, ...cleanup] : cleanup,
                "Preparation cleanup failed.", { cause: failure ?? cleanup[0] }));
            else if (failure !== undefined) resolve(failure);
            else if (code !== 0)
              resolve({
                success: false,
                type: "run",
                stage: "exit",
                message:
                  `preparation exited with ${signal ?? code}` +
                  (typeof told !== "string" && typeof told.failure === "string"
                    ? `: ${told.failure}`
                    : ""),
              });
            else resolve(judgeReport(told));
          } catch (error) {
            if (!failure && !cleanup.length) reject(error);
            else {
              const errors = failure ? [failure, ...cleanup, error] : [...cleanup, error];
              reject(new AggregateError(errors, "Preparation settlement failed.", { cause: errors[0] }));
            }
          }
        },
      );
      // A crashing child closes stdin. Its close event owns settlement.
      child.stdin!.on("error", (): void => undefined);
      try {
        child.stdin!.end(input);
      } catch (error) {
        fail(error);
      }
    },
  );
}

/** Decode the child's last report, the text of its terminal state, or say why there is none. */
function readReport(stdout: string, reserve: (bytes: number) => void): IReport | string {
  const prefix = PAGE_ARCHIVE_REPORT + " ";
  let start = stdout.lastIndexOf("\n" + prefix);
  if (start < 0 && !stdout.startsWith(prefix)) return "preparation reported no result";
  start += 1 + prefix.length;
  const end = stdout.indexOf("\n", start);
  const text = stdout.slice(start, end < 0 ? undefined : end);
  reserve(Buffer.byteLength(text));
  let decoded: unknown;
  try {
    decoded = JSON.parse(text);
  } catch {
    return "preparation report was not JSON";
  }
  return typeof decoded !== "object" || decoded === null || Array.isArray(decoded)
    ? "preparation report was not an object"
    : decoded;
}

/** Judge the report of a child that ended well. */
function judgeReport(told: IReport | string): IPageArchiveOutcome {
  if (typeof told === "string")
    return { success: false, type: "run", stage: "report", message: told };
  const { identity, bytes }: IReport = told;
  if (
    typeof identity !== "string" ||
    !AutoMovieGeometrySha256DigestPattern.test(identity)
  )
    return {
      success: false,
      type: "run",
      stage: "report",
      message: "preparation reported no content identity",
    };
  if (typeof bytes !== "number" || !Number.isSafeInteger(bytes) || bytes < 0)
    return {
      success: false,
      type: "run",
      stage: "report",
      message: "preparation reported no byte length",
    };
  return { success: true, identity, bytes };
}

/** What the child says of itself, not yet checked. */
interface IReport {
  /** Optional measurements. Their validity never decides archive admission. */
  readonly usage?: unknown;
  /** The archive's identity and size, of a child that ended well. */
  readonly identity?: unknown;
  readonly bytes?: unknown;

  /** The error of one that did not. */
  readonly failure?: unknown;

  /** The bytes of the stage results that it kept, when there are any. */
  readonly kept?: unknown;
}

/** The display text of any thrown value. */
function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
