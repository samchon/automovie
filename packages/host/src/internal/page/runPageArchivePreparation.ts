import { AutoMovieGeometrySha256DigestPattern } from "@automovie/geometry";
import { spawn, type ChildProcess } from "node:child_process";
import { randomUUID } from "node:crypto";
import { addAbortListener } from "node:events";
import { mkdir, rm, writeFile } from "node:fs/promises";
import * as path from "node:path";

import type { IPageArchiveOutcome } from "./IPageArchiveOutcome";
import type { IPageArchivePreparationProps } from "./IPageArchivePreparationProps";
import { abortedPageArchivePreparation } from "./abortedPageArchivePreparation";
import { bundlePageArchivePreparation } from "./bundlePageArchivePreparation";
import { trimCacheFolder } from "./trimCacheFolder";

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
  const bundle: string = path.join(
    path.dirname(props.output),
    `prepare-${process.pid}-${randomUUID()}.cjs`,
  );
  if (props.signal?.aborted) return abortedPageArchivePreparation();
  let text: string;
  const resolvedRoot: string = path.resolve(props.root);
  const entryFile: string = path.resolve(resolvedRoot, props.entry);
  if (props.bundle !== undefined) {
    try {
      text = await props.bundle(props.esbuild, resolvedRoot, entryFile, REPORT);
      if (props.signal?.aborted) return abortedPageArchivePreparation();
    } catch (error) {
      return { success: false, type: "build", message: messageOf(error) };
    }
  } else {
    const cacheKey: string = `${resolvedRoot}\0${entryFile}`;
    const cached: string | undefined = props.bundleCache?.get(cacheKey);
    if (cached !== undefined) {
      text = cached;
    } else {
      try {
        text =
          await bundlePageArchivePreparation(props.esbuild, resolvedRoot, entryFile, REPORT);
        if (props.signal?.aborted) return abortedPageArchivePreparation();
        props.bundleCache?.set(cacheKey, text);
      } catch (error) {
        return { success: false, type: "build", message: messageOf(error) };
      }
    }
  }
  try {
    await writeFile(bundle, text);
    if (props.signal?.aborted) return abortedPageArchivePreparation();
    const outcome: IPageArchiveOutcome = await run(props, bundle);
    if (props.stages !== undefined)
      await trimCacheFolder(props.stages, STAGE_BYTES);
    return outcome;
  } finally {
    await rm(bundle, { force: true });
  }
}

/** Spawn the bundled child and decode its terminal report. */
async function run(
  props: IPageArchivePreparationProps,
  bundle: string,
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
    stages: props.stages,
  });
  if (props.signal?.aborted) return abortedPageArchivePreparation();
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
          forward(chunk);
        } catch (error) {
          fail(error);
        }
      });
      child.stdout!.setEncoding("utf8");
      child.stdout!.on("data", (chunk: string): void => {
        stdout.push(chunk);
      });
      child.once(
        "close",
        (code: number | null, signal: NodeJS.Signals | null): void => {
          clearTimeout(timer);
          listener?.[Symbol.dispose]();
          if (failure !== undefined) resolve(failure);
          else if (code !== 0) {
            const reason: string | null = readFailure(stdout.join(""));
            resolve({
              success: false,
              type: "run",
              stage: "exit",
              message:
                `preparation exited with ${signal ?? code}` +
                (reason === null ? "" : `: ${reason}`),
            });
          } else resolve(report(stdout.join("")));
        },
      );
      // A crashing child closes stdin. Its close event owns settlement.
      child.stdin!.on("error", (): void => undefined);
      child.stdin!.end(input);
    },
  );
}

/** The child's last report, the text of its terminal state. */
function readReport(stdout: string): string | undefined {
  return stdout
    .split("\n")
    .filter((line: string): boolean => line.startsWith(`${REPORT} `))
    .at(-1)
    ?.slice(REPORT.length + 1);
}

/** The error the child reported before it exited; null when it died without one. */
function readFailure(stdout: string): string | null {
  try {
    const { failure }: { failure?: unknown } = JSON.parse(
      readReport(stdout) ?? "{}",
    );
    return typeof failure === "string" ? failure : null;
  } catch {
    return null;
  }
}

/** Decode the child's report of a finished archive. */
function report(stdout: string): IPageArchiveOutcome {
  const text: string | undefined = readReport(stdout);
  if (text === undefined)
    return {
      success: false,
      type: "run",
      stage: "report",
      message: "preparation reported no result",
    };
  let decoded: unknown;
  try {
    decoded = JSON.parse(text);
  } catch {
    return {
      success: false,
      type: "run",
      stage: "report",
      message: "preparation report was not JSON",
    };
  }
  if (typeof decoded !== "object" || decoded === null || Array.isArray(decoded))
    return {
      success: false,
      type: "run",
      stage: "report",
      message: "preparation report was not an object",
    };
  const record: Record<string, unknown> = decoded as Record<string, unknown>;
  const identity: unknown = record.identity;
  const bytes: unknown = record.bytes;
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

/** The sentinel prefixing the child's single machine-read stdout line. */
const REPORT: string = "automovie.archive.prepare";

/** Bytes of kept stage results. */
const STAGE_BYTES: number = 1024 ** 3;

/** The display text of any thrown value. */
function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
