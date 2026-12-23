import { AutoMovieGeometrySha256DigestPattern } from "@automovie/geometry";
import { spawn, type ChildProcess } from "node:child_process";
import { randomUUID } from "node:crypto";
import { addAbortListener } from "node:events";
import { mkdir, rm, writeFile } from "node:fs/promises";
import * as path from "node:path";

import type { IPageArchivePreparationProps } from "./IPageArchivePreparationProps";
import type { IPageArchiveOutcome } from "./IPageArchiveOutcome";
import { abortedPageArchivePreparation } from "./abortedPageArchivePreparation";

/**
 * Prepare one archive in a child process, outside the CLI host.
 *
 * The entry is bundled for a plain `node` child by the production's own
 * esbuild, so cold preparation never executes in Chromium: the archive
 * plugin ships only the preparation input on stdin, and the child writes the
 * archive to the staging file before reporting its identity on stdout. A
 * failure inside the child — an error, a timeout or a missing report — leaves
 * the store untouched, so the browser falls back to its in-page preparation.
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
  const cacheKey: string = `${resolvedRoot}\0${props.prepares}\0${entryFile}`;
  const cached: string | undefined = props.bundleCache?.get(cacheKey);
  if (cached !== undefined) {
    text = cached;
  } else {
    try {
      const result: import("esbuild").BuildResult<{ write: false }> =
        await props.esbuild.build({
          absWorkingDir: resolvedRoot,
          stdin: {
            contents: harnessSource(entryFile, props.prepares),
            resolveDir: resolvedRoot,
            loader: "ts",
            sourcefile: "prepare-archive.ts",
          },
          bundle: true,
          platform: "node",
          format: "cjs",
          target: "es2022",
          write: false,
          logLevel: "silent",
        });
      if (props.signal?.aborted) return abortedPageArchivePreparation();
      text = result.outputFiles[0]!.text;
      props.bundleCache?.set(cacheKey, text);
    } catch (error) {
      return { success: false, type: "build", message: messageOf(error) };
    }
  }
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
  });
  if (props.signal?.aborted) return abortedPageArchivePreparation();
  const child: ChildProcess = spawn(process.execPath, childArgs, {
    stdio: ["pipe", "pipe", "pipe"],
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
          else if (code !== 0)
            resolve({
              success: false,
              type: "run",
              stage: "exit",
              message: `preparation exited with ${signal ?? code}`,
            });
          else resolve(report(stdout.join("")));
        },
      );
      // A crashing child closes stdin. Its close event owns settlement.
      child.stdin!.on("error", (): void => undefined);
      child.stdin!.end(input);
    },
  );
}

/** Decode the last report line, the child's terminal state. */
function report(stdout: string): IPageArchiveOutcome {
  const lines: string[] = stdout
    .split("\n")
    .filter((line: string): boolean => line.startsWith(`${REPORT} `));
  const line: string | undefined = lines[lines.length - 1];
  if (line === undefined)
    return {
      success: false,
      type: "run",
      message: "preparation reported no result",
    };
  let decoded: unknown;
  try {
    decoded = JSON.parse(line.slice(REPORT.length + 1));
  } catch {
    return {
      success: false,
      type: "run",
      message: "preparation report was not JSON",
    };
  }
  if (typeof decoded !== "object" || decoded === null || Array.isArray(decoded))
    return {
      success: false,
      type: "run",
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
      message: "preparation reported no content identity",
    };
  if (typeof bytes !== "number" || !Number.isSafeInteger(bytes) || bytes < 0)
    return {
      success: false,
      type: "run",
      message: "preparation reported no byte length",
    };
  return { success: true, identity, bytes };
}

/**
 * Import the named preparation entry so esbuild reports a missing export.
 */
function harnessSource(entry: string, prepares: string): string {
  const specifier: string = JSON.stringify(entry.split(path.sep).join("/"));
  const childRunner: string = JSON.stringify(
    path.join(__dirname, "runPageArchiveChild").split(path.sep).join("/"),
  );
  return [
    `import { ${prepares} as prepare } from ${specifier};`,
    `import * as entry from ${specifier};`,
    `import { runPageArchiveChild } from ${childRunner};`,
    ``,
    `runPageArchiveChild(prepare, "${REPORT}", entry.divided).catch(`,
    `  (error: unknown): void => {`,
    `    console.error(`,
    `      error instanceof Error ? error.stack ?? error.message : String(error),`,
    `    );`,
    `    process.exitCode = 1;`,
    `  },`,
    `);`,
    ``,
  ].join("\n");
}

/** The sentinel prefixing the child's single machine-read stdout line. */
const REPORT: string = "automovie.archive.prepare";

/** The display text of any thrown value. */
function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
