import { spawn, type ChildProcess } from "node:child_process";
import { addAbortListener } from "node:events";
import { randomUUID } from "node:crypto";
import { mkdir, rm, writeFile } from "node:fs/promises";
import * as path from "node:path";

import { AutoMovieCoreSha256DigestPattern } from "@automovie/core";

import { abortedHumanSkinPreparation } from "./abortedHumanSkinPreparation";
import type { IHumanSkinPrepareOutcome } from "./IHumanSkinPrepareOutcome";
import type { IHumanSkinPreparationProps } from "./IHumanSkinPreparationProps";

/**
 * Prepare one skin archive in a child process, outside the CLI host.
 *
 * The entry is bundled for a plain `node` child by the production's own
 * esbuild, so cold preparation never executes in Chromium: the skin cache
 * plugin ships only the preparation input on stdin, and the child writes the
 * archive to the staging file before reporting its identity on stdout. A
 * failure inside the child — an error, a timeout or a missing report — leaves
 * the store untouched, so the browser falls back to its in-page preparation.
 */
export async function runHumanSkinPreparation(
  props: IHumanSkinPreparationProps,
): Promise<IHumanSkinPrepareOutcome> {
  if (props.signal?.aborted) return abortedHumanSkinPreparation();
  await mkdir(path.dirname(props.output), { recursive: true });
  const bundle: string = path.join(
    path.dirname(props.output),
    `prepare-${process.pid}-${randomUUID()}.cjs`,
  );
  if (props.signal?.aborted) return abortedHumanSkinPreparation();
  let text: string;
  const resolvedRoot: string = path.resolve(props.root);
  const entryFile: string = path.resolve(resolvedRoot, props.entry);
  const cacheKey: string = `${resolvedRoot}\0${entryFile}`;
  const cached: string | undefined = props.bundleCache?.get(cacheKey);
  if (cached !== undefined) {
    text = cached;
  } else {
    try {
      const result: import("esbuild").BuildResult<{ write: false }> =
        await props.esbuild.build({
          absWorkingDir: resolvedRoot,
          stdin: {
            contents: harnessSource(entryFile),
            resolveDir: resolvedRoot,
            loader: "ts",
            sourcefile: "prepare-human-skin.ts",
          },
          bundle: true,
          platform: "node",
          format: "cjs",
          target: "es2022",
          write: false,
          logLevel: "silent",
        });
      if (props.signal?.aborted) return abortedHumanSkinPreparation();
      text = result.outputFiles[0]!.text;
      props.bundleCache?.set(cacheKey, text);
    } catch (error) {
      return { success: false, type: "build", message: messageOf(error) };
    }
  }
  try {
    await writeFile(bundle, text);
    if (props.signal?.aborted) return abortedHumanSkinPreparation();
    return await run(props, bundle);
  } finally {
    await rm(bundle, { force: true });
  }
}

/** Spawn the bundled child and decode its terminal report. */
async function run(
  props: IHumanSkinPreparationProps,
  bundle: string,
): Promise<IHumanSkinPrepareOutcome> {
  // The child may hold the whole skin in memory; cap its heap at the memory
  // free when it starts, falling back to Node's default below 512 MiB so a
  // tight environment does not crash V8 on startup.
  const freeMiB: number = Math.floor(
    process.availableMemory() / (1024 * 1024),
  );
  const childArgs: string[] =
    freeMiB >= 512 ? [`--max-old-space-size=${freeMiB}`, bundle] : [bundle];
  // Encode before spawning so an unserializable input cannot orphan a child.
  const input: string = JSON.stringify({
    spec: props.spec,
    output: props.output,
    ...(props.workers === undefined ? {} : { workers: props.workers }),
    timeoutMs: props.timeoutMs,
  });
  if (props.signal?.aborted) return abortedHumanSkinPreparation();
  const child: ChildProcess = spawn(process.execPath, childArgs, {
    stdio: ["pipe", "pipe", "pipe"],
  });
  const forward: (chunk: string) => void =
    props.stderr ??
    ((chunk: string): void => {
      process.stderr.write(chunk);
    });
  return await new Promise<IHumanSkinPrepareOutcome>(
    (resolve: (outcome: IHumanSkinPrepareOutcome) => void): void => {
      let failure: IHumanSkinPrepareOutcome | undefined;
      const stop = (reason: IHumanSkinPrepareOutcome): void => {
        if (failure !== undefined) return;
        failure = reason;
        if (child.exitCode === null && child.signalCode === null && child.pid !== undefined)
          child.kill("SIGKILL");
        // A descendant can keep inherited pipes open after the child exits.
        child.stdin!.destroy();
        child.stdout!.destroy();
        child.stderr!.destroy();
      };
      const fail = (error: unknown): void => stop({
        success: false,
        type: "run",
        message: `preparation process failed: ${messageOf(error)}`,
      });
      const timer: NodeJS.Timeout = setTimeout((): void => stop({
        success: false,
        type: "run",
        message: `preparation budget of ${props.timeoutMs} ms expired`,
      }), props.timeoutMs);
      const listener: Disposable | undefined = props.signal === undefined
        ? undefined
        : addAbortListener(props.signal, (): void => stop(abortedHumanSkinPreparation()));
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
function report(stdout: string): IHumanSkinPrepareOutcome {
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
    !AutoMovieCoreSha256DigestPattern.test(identity)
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
 * The bundle's source: re-enter `runHumanSkinChild` for both the child's main
 * thread and any `worker_threads` workers spawned from the same CJS bundle
 * (`__filename`). Keeps the named `prepareHumanSkinArchive` import so entries
 * missing that export still fail at esbuild time with `No matching export`.
 */
function harnessSource(entry: string): string {
  const specifier: string = JSON.stringify(entry.split(path.sep).join("/"));
  const childRunner: string = JSON.stringify(
    path.join(__dirname, "runHumanSkinChild").split(path.sep).join("/"),
  );
  return [
    `import { prepareHumanSkinArchive } from ${specifier};`,
    `import { runHumanSkinChild } from ${childRunner};`,
    ``,
    `runHumanSkinChild(prepareHumanSkinArchive, __filename, "${REPORT}").catch(`,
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
const REPORT: string = "automovie.human-skin.prepare";

/** The display text of any thrown value. */
function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
