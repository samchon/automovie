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
  const account = props.trial.beginChild();
  try {
    return await execute(props, bundle, account);
  } finally {
    // No terminal account on spawn failure, cancellation or a killed child.
    account.finish(undefined);
  }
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
  const input: string = JSON.stringify({
    spec: props.spec,
    output: props.output,
    stages: props.stages?.folder,
    whole: props.stages?.whole,
    ...(account && { limits: account.limits }),
  });
  if (props.signal?.aborted) return abortedPageArchivePreparation();
  // The encoded input can remain queued until the pipe flushes or closes.
  const trial = props.trial;
  if (!trial) return communicate(props, childArgs, input);
  const size = Buffer.byteLength(input);
  const releaseInput = trial.reserve(size);
  trial.debit("traversed", size);
  const output: (() => void)[] = [];
  try {
    return await communicate(props, childArgs, input, account, releaseInput, output);
  } finally {
    releaseInput();
    for (const release of output) release();
  }
}

async function communicate(
  props: IPageArchivePreparationProps,
  childArgs: string[],
  input: string,
  account?: ReturnType<NonNullable<IPageArchivePreparationProps["trial"]>["beginChild"]>,
  releaseInput?: () => void,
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
    (resolve: (outcome: IPageArchiveOutcome) => void): void => {
      let failure: IPageArchiveOutcome | undefined;
      const stop = (reason: IPageArchiveOutcome): void => {
        if (failure !== undefined) return;
        failure = reason;
        if (
          child.exitCode === null && child.signalCode === null && child.pid !== undefined
        )
          child.kill("SIGKILL");
        // A descendant can keep inherited pipes open after the child exits.
        child.stdin!.destroy();
        child.stdout!.destroy();
        child.stderr!.destroy();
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
          forward(chunk);
        } catch (error) {
          fail(error);
        }
      });
      child.stdout!.setEncoding("utf8");
      child.stdout!.on("data", (chunk: string): void => {
        if (trial && output) {
          trial.debit("traversed", Buffer.byteLength(chunk));
          // Allow two bytes per retained UTF-16 code unit through report parsing.
          output.push(trial.reserve(2 * chunk.length));
        }
        stdout.push(chunk);
      });
      child.once(
        "close",
        (code: number | null, signal: NodeJS.Signals | null): void => {
          clearTimeout(timer);
          listener?.[Symbol.dispose]();
          const told: IReport | string = readReport(stdout.join(""));
          if (account) {
            const usage = typeof told === "string" ? undefined : told.usage;
            // A signal or a broken pipe can interrupt a child after its last report.
            const interrupted = failure !== undefined || signal !== null || code === null;
            account.finish(interrupted && usage && typeof usage === "object"
              ? { ...usage, incomplete: true }
              : usage);
          }
          if (props.stages !== undefined) {
            // A child that ended without a report may have kept any number.
            const kept: unknown = typeof told === "string" ? Infinity : told.kept;
            if (typeof kept === "number" && kept > 0) props.stages.wrote(kept);
          }
          if (failure !== undefined) resolve(failure);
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
        },
      );
      // A crashing child closes stdin. Its close event owns settlement.
      if (releaseInput) child.stdin!.once("finish", releaseInput);
      child.stdin!.on("error", (): void => undefined);
      child.stdin!.end(input);
    },
  );
}

/** Decode the child's last report, the text of its terminal state, or say why there is none. */
function readReport(stdout: string): IReport | string {
  const text: string | undefined = stdout
    .split("\n")
    .filter((line: string): boolean => line.startsWith(`${PAGE_ARCHIVE_REPORT} `))
    .at(-1)
    ?.slice(PAGE_ARCHIVE_REPORT.length + 1);
  if (text === undefined) return "preparation reported no result";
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
