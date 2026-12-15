import {
  MessageChannel,
  Worker,
  receiveMessageOnPort,
  type MessagePort,
} from "node:worker_threads";

import { AutoMovieCoreImplicitSkinning } from "@automovie/core";
import type { IAutoMovieImplicitRegion } from "@automovie/interface";

import type { IHumanSkinContactBakeContext } from "./IHumanSkinContactBakeContext";
import type { IHumanSkinContactExecutor } from "./IHumanSkinContactExecutor";
import type { IHumanSkinContactFitInput } from "./IHumanSkinContactFitInput";
import type { IHumanSkinContactSampleRequest } from "./IHumanSkinContactSampleRequest";
import type { IHumanSkinContactSampleResult } from "./IHumanSkinContactSampleResult";
import type { IHumanSkinContactWorkerDispatch } from "./IHumanSkinContactWorkerDispatch";
import type { IHumanSkinContactWorkerPool } from "./IHumanSkinContactWorkerPool";
import type { IHumanSkinContactWorkerPoolOptions } from "./IHumanSkinContactWorkerPoolOptions";
import { packSharedBufferView } from "./packSharedBufferView";

/**
 * Create a deterministic `worker_threads` pool (with a zero-thread synchronous
 * fallback when `workerCount === 0`) for self-contact field fitting and hinge
 * baking.
 *
 * Immutable bulk mesh arrays (`positions`, `normals`, `indices`,
 * `vertexRegions`, `boneIndices`, `weights`) are packed once into
 * `SharedArrayBuffer`-backed typed views and shared read-only across every
 * worker. Each batch partitions `[0, count)` via
 * `AutoMovieCoreImplicitSkinning.partitionRange`, waits without polling via
 * `Atomics.wait`, drains replies synchronously via `receiveMessageOnPort`
 * verified against a monotonic `batchId`, and writes each slice to its exact
 * input indices `[start, end)` so synchronous fallback, 1 worker and N workers
 * produce bit-identical results.
 *
 * Any post-ready worker error, unexpected worker exit, batch timeout or reply
 * protocol desynchronization transitions the pool into a terminal failed state,
 * starts worker termination, rejects all subsequent reuse, and keeps `close()`
 * effective and idempotent.
 */
export async function createHumanSkinContactWorkerPool(
  options: IHumanSkinContactWorkerPoolOptions,
): Promise<IHumanSkinContactWorkerPool> {
  const workerCount: number = Math.max(0, Math.floor(options.workerCount));
  if (workerCount === 0) {
    let closedSync: boolean = false;
    const dispatch: IHumanSkinContactWorkerDispatch =
      options.createFallbackDispatch();
    const assertOpen = (): void => {
      if (closedSync) throw new Error("Contact worker pool is already closed.");
    };
    const executor: IHumanSkinContactExecutor = {
      fitRegions(
        input: IHumanSkinContactFitInput,
      ): (IAutoMovieImplicitRegion | null)[] {
        assertOpen();
        return dispatch.fitRegions(input);
      },
      withBakeContext<T>(
        context: IHumanSkinContactBakeContext,
        run: (
          sampleWave: (
            requests: readonly IHumanSkinContactSampleRequest[],
          ) => IHumanSkinContactSampleResult[],
        ) => T,
      ): T {
        assertOpen();
        dispatch.initBake(context);
        try {
          return run(
            (
              requests: readonly IHumanSkinContactSampleRequest[],
            ): IHumanSkinContactSampleResult[] => {
              assertOpen();
              return dispatch.sampleWave(requests);
            },
          );
        } finally {
          dispatch.clearBake();
        }
      },
    };
    return {
      workerCount: 0,
      runContact<T>(run: (exec: IHumanSkinContactExecutor) => T): T {
        assertOpen();
        return run(executor);
      },
      close: async (): Promise<void> => {
        closedSync = true;
      },
    };
  }

  const timeoutMs: number = options.timeoutMs ?? DEFAULT_BATCH_TIMEOUT_MS;
  const startupTimeoutMs: number = options.startupTimeoutMs ?? timeoutMs;
  const control: Int32Array<SharedArrayBuffer> = new Int32Array(
    new SharedArrayBuffer(20),
  );
  const requestPorts: MessagePort[] = [];
  const replyPorts: MessagePort[] = [];
  const fatalChannel: MessageChannel = new MessageChannel();

  let monitor: Worker | undefined;
  let monitorExited: boolean = false;
  let started: boolean = false;
  let closing: boolean = false;
  let closed: boolean = false;
  let terminalError: Error | undefined;
  let closePromise: Promise<void> | undefined;
  let nextBatchId: number = 1;
  let contactDepth: number = 0;
  let lastSharedPositionsSource: ArrayLike<number> | undefined;
  let lastSharedPositions: Float64Array<SharedArrayBuffer> | undefined;
  let lastSharedNormalsSource: ArrayLike<number> | undefined;
  let lastSharedNormals: Float64Array<SharedArrayBuffer> | undefined;

  function clearSharedGeometryCache(): void {
    lastSharedPositionsSource = undefined;
    lastSharedPositions = undefined;
    lastSharedNormalsSource = undefined;
    lastSharedNormals = undefined;
  }

  function ensureClosing(): Promise<void> {
    // Publish closing state atomically before notifying monitor or workers
    // (pbrt-v3 ParallelCleanup 13d871faae88; godot WorkerThreadPool::finish
    // 7c97c297793c) so orderly teardown exits never race into CTRL_FATAL.
    Atomics.store(control, CTRL_CLOSING, 1);
    closing = true;
    closed = true;
    clearSharedGeometryCache();
    closePromise ??= terminatePool(
      monitor,
      (): boolean => monitorExited,
      requestPorts,
      replyPorts,
      fatalChannel.port1,
    );
    return closePromise;
  }

  function poison(error: Error): Error {
    terminalError ??= error;
    Atomics.store(control, CTRL_FAILED, 1);
    Atomics.store(control, CTRL_PENDING, 0);
    Atomics.notify(control, CTRL_PENDING);
    if (started) void ensureClosing().catch((): void => undefined);
    return terminalError;
  }

  function readFatalWorkerError(): Error | undefined {
    const failedSlot: number = Atomics.load(control, CTRL_FATAL);
    if (failedSlot === 0) return undefined;
    const failedWorker: number = failedSlot - 1;
    let detail: string | undefined;
    if (failedWorker >= 0 && failedWorker < replyPorts.length) {
      for (;;) {
        const message: { message: unknown } | undefined = receiveMessageOnPort(
          replyPorts[failedWorker]!,
        );
        if (message === undefined) break;
        const reply: IWorkerReply = message.message as IWorkerReply;
        if (!reply.ok && typeof reply.error === "string") detail = reply.error;
      }
    }
    let monitorDetail: string | undefined;
    for (;;) {
      const message: { message: unknown } | undefined = receiveMessageOnPort(
        fatalChannel.port1,
      );
      if (message === undefined) break;
      const report: { workerId?: number; error?: unknown } =
        message.message as { workerId?: number; error?: unknown };
      if (typeof report.error === "string") {
        if (report.workerId === failedWorker && monitorDetail === undefined)
          monitorDetail = report.error;
        else if (monitorDetail === undefined) monitorDetail = report.error;
      }
    }
    const chosen: string | undefined = detail ?? monitorDetail;
    if (failedWorker === workerCount)
      return new Error(
        chosen !== undefined
          ? `Contact worker monitor crashed: ${chosen}`
          : "Contact worker monitor exited unexpectedly.",
      );
    return new Error(
      chosen !== undefined
        ? `Contact worker ${failedWorker} crashed: ${chosen}`
        : `Contact worker ${failedWorker} exited unexpectedly.`,
    );
  }

  function assertUsable(): void {
    if (terminalError !== undefined)
      throw new Error(
        `Contact worker pool is unusable after prior failure: ${terminalError.message}`,
      );
    if (closed || closing)
      throw new Error("Contact worker pool is already closed.");
    const fatal: Error | undefined = readFatalWorkerError();
    if (fatal !== undefined) {
      poison(fatal);
      throw new Error(
        `Contact worker pool is unusable after prior failure: ${terminalError!.message}`,
      );
    }
  }

  try {
    const workerRequestPorts: MessagePort[] = [];
    const workerReplyPorts: MessagePort[] = [];
    for (let w: number = 0; w < workerCount; ++w) {
      const requestChannel: MessageChannel = new MessageChannel();
      const replyChannel: MessageChannel = new MessageChannel();
      requestPorts.push(requestChannel.port1);
      replyPorts.push(replyChannel.port1);
      workerRequestPorts.push(requestChannel.port2);
      workerReplyPorts.push(replyChannel.port2);
    }
    // Spawn compute workers under a tiny unblocked monitor thread so any
    // native or V8 OOM worker death still fires worker "error"/"exit" and
    // notifies `CTRL_FATAL`/`CTRL_PENDING` while the main thread blocks in
    // synchronous `Atomics.wait`.
    try {
      monitor = new Worker(MONITOR_WORKER_SOURCE, {
        eval: true,
        execArgv: [],
        resourceLimits: { maxOldGenerationSizeMb: MONITOR_MAX_OLD_GEN_MIB },
        workerData: {
          workerCount,
          workerScript: options.workerScript,
          eval: options.eval === true,
          control: control.buffer,
          fatalPort: fatalChannel.port2,
          requestPorts: workerRequestPorts,
          replyPorts: workerReplyPorts,
          ...(options.resourceLimits === undefined
            ? {}
            : { resourceLimits: options.resourceLimits }),
        },
        transferList: [
          fatalChannel.port2,
          ...workerRequestPorts,
          ...workerReplyPorts,
        ],
      });
    } catch (spawnError: unknown) {
      fatalChannel.port2.close();
      for (const port of workerRequestPorts) port.close();
      for (const port of workerReplyPorts) port.close();
      throw spawnError;
    }
    monitor.on("error", (error: unknown): void => {
      if (closing) return;
      poison(
        new Error(
          `Contact worker monitor crashed: ${formatErrorMessage(error)}`,
        ),
      );
    });
    monitor.on("exit", (code: number): void => {
      monitorExited = true;
      if (closing) return;
      poison(
        new Error(
          `Contact worker monitor exited unexpectedly with code ${code}.`,
        ),
      );
    });
    await awaitMonitorReady(monitor, startupTimeoutMs);
    started = true;
    if (terminalError !== undefined) throw terminalError;
  } catch (error: unknown) {
    started = true;
    await ensureClosing();
    throw error;
  }

  function waitBatch(activeCount: number): void {
    const deadline: number = Date.now() + timeoutMs;
    for (;;) {
      if (terminalError !== undefined) throw terminalError;
      const fatalBefore: Error | undefined = readFatalWorkerError();
      if (fatalBefore !== undefined) throw poison(fatalBefore);
      const remaining: number = Atomics.load(control, CTRL_PENDING);
      if (remaining <= 0) break;
      const budget: number = deadline - Date.now();
      if (budget <= 0) {
        const timeoutError: Error = new Error(
          `Contact worker pool timed out after ${timeoutMs} ms waiting for ${remaining}/${activeCount} workers.`,
        );
        throw poison(timeoutError);
      }
      const status: "ok" | "not-equal" | "timed-out" = Atomics.wait(
        control,
        CTRL_PENDING,
        remaining,
        Math.min(budget, WAIT_SLICE_MS),
      );
      if (terminalError !== undefined) throw terminalError;
      const fatalAfter: Error | undefined = readFatalWorkerError();
      if (fatalAfter !== undefined) throw poison(fatalAfter);
      if (status === "timed-out" && Date.now() >= deadline) {
        const timeoutError: Error = new Error(
          `Contact worker pool timed out after ${timeoutMs} ms waiting for ${Atomics.load(control, CTRL_PENDING)}/${activeCount} workers.`,
        );
        throw poison(timeoutError);
      }
    }
    const fatalDone: Error | undefined = readFatalWorkerError();
    if (fatalDone !== undefined) throw poison(fatalDone);
    if (terminalError !== undefined) throw terminalError;
  }

  function drainReplies<R extends IWorkerReply>(
    count: number,
    expectedBatchId: number,
  ): R[] {
    const replies: R[] = new Array<R>(count);
    let firstTaskError: Error | undefined;
    let firstProtocolError: Error | undefined;
    for (let w: number = 0; w < count; ++w) {
      const message: { message: unknown } | undefined = receiveMessageOnPort(
        replyPorts[w]!,
      );
      if (message === undefined) {
        firstProtocolError ??= new Error(
          `Contact worker ${w} completed without posting a reply.`,
        );
        continue;
      }
      const reply: R = message.message as R;
      if (reply.batchId !== expectedBatchId) {
        firstProtocolError ??= new Error(
          `Contact worker ${w} replied with batch ${String(reply.batchId)}, expected ${expectedBatchId}.`,
        );
        continue;
      }
      if (!reply.ok) {
        firstTaskError ??= new Error(
          `Contact worker ${w} failed: ${reply.error ?? "unknown error"}`,
        );
        continue;
      }
      replies[w] = reply;
    }
    if (firstProtocolError !== undefined) throw poison(firstProtocolError);
    if (firstTaskError !== undefined) throw firstTaskError;
    return replies;
  }

  function postOrPoison(workerIndex: number, message: unknown): void {
    try {
      requestPorts[workerIndex]!.postMessage(message);
    } catch (error: unknown) {
      throw poison(
        new Error(
          `Failed to dispatch batch to contact worker ${workerIndex}: ${formatErrorMessage(error)}`,
        ),
      );
    }
  }

  function sharedPositionsFor(
    positions: ArrayLike<number>,
  ): Float64Array<SharedArrayBuffer> {
    if (
      lastSharedPositionsSource === positions &&
      lastSharedPositions !== undefined
    )
      return lastSharedPositions;
    const packed: Float64Array<SharedArrayBuffer> = packSharedBufferView(
      positions,
      "f64",
    );
    lastSharedPositionsSource = positions;
    lastSharedPositions = packed;
    return packed;
  }

  function sharedNormalsFor(
    normals: ArrayLike<number>,
  ): Float64Array<SharedArrayBuffer> {
    if (lastSharedNormalsSource === normals && lastSharedNormals !== undefined)
      return lastSharedNormals;
    const packed: Float64Array<SharedArrayBuffer> = packSharedBufferView(
      normals,
      "f64",
    );
    lastSharedNormalsSource = normals;
    lastSharedNormals = packed;
    return packed;
  }

  function broadcastAll(
    buildMessage: (batchId: number) => unknown,
  ): void {
    assertUsable();
    const batchId: number = nextBatchId++;
    Atomics.store(control, CTRL_FAILED, 0);
    Atomics.store(control, CTRL_PENDING, workerCount);
    const message: unknown = buildMessage(batchId);
    for (let w: number = 0; w < workerCount; ++w) postOrPoison(w, message);
    waitBatch(workerCount);
    drainReplies<IWorkerReply>(workerCount, batchId);
  }

  const executor: IHumanSkinContactExecutor = {
    fitRegions(
      input: IHumanSkinContactFitInput,
    ): (IAutoMovieImplicitRegion | null)[] {
      assertUsable();
      const count: number = input.tasks.length;
      if (count === 0) return [];
      const sharedPositions: Float64Array<SharedArrayBuffer> =
        sharedPositionsFor(input.positions);
      const sharedNormals: Float64Array<SharedArrayBuffer> = sharedNormalsFor(
        input.normals,
      );
      const ranges: AutoMovieCoreImplicitSkinning.IWorkRange[] =
        AutoMovieCoreImplicitSkinning.partitionRange(count, workerCount);
      const batchId: number = nextBatchId++;
      Atomics.store(control, CTRL_FAILED, 0);
      Atomics.store(control, CTRL_PENDING, ranges.length);
      for (let w: number = 0; w < ranges.length; ++w) {
        const range: AutoMovieCoreImplicitSkinning.IWorkRange = ranges[w]!;
        postOrPoison(w, {
          type: "fit-regions",
          batchId,
          positions: sharedPositions,
          normals: sharedNormals,
          tasks: input.tasks.slice(range.start, range.end),
        });
      }
      waitBatch(ranges.length);
      const replies: IFitReply[] = drainReplies<IFitReply>(
        ranges.length,
        batchId,
      );
      const out: (IAutoMovieImplicitRegion | null)[] = new Array<
        IAutoMovieImplicitRegion | null
      >(count).fill(null);
      for (let w: number = 0; w < ranges.length; ++w) {
        const range: AutoMovieCoreImplicitSkinning.IWorkRange = ranges[w]!;
        const reply: IFitReply = replies[w]!;
        for (let i: number = 0; i < reply.fields.length; ++i)
          out[range.start + i] = reply.fields[i]!;
      }
      return out;
    },

    withBakeContext<T>(
      context: IHumanSkinContactBakeContext,
      run: (
        sampleWave: (
          requests: readonly IHumanSkinContactSampleRequest[],
        ) => IHumanSkinContactSampleResult[],
      ) => T,
    ): T {
      assertUsable();
      const sharedContext: IHumanSkinContactBakeContext = packSharedBakeContext(
        context,
        sharedPositionsFor(context.positions),
        context.normals === null ? null : sharedNormalsFor(context.normals),
      );
      let result: T | undefined;
      let runError: unknown;
      let failed: boolean = false;
      let cleanupError: unknown;
      let cleanupFailed: boolean = false;
      try {
        broadcastAll((batchId: number) => ({
          type: "init-bake",
          batchId,
          context: sharedContext,
        }));
        result = run(
          (
            requests: readonly IHumanSkinContactSampleRequest[],
          ): IHumanSkinContactSampleResult[] => {
            assertUsable();
            const count: number = requests.length;
            if (count === 0) return [];
            const ranges: AutoMovieCoreImplicitSkinning.IWorkRange[] =
              AutoMovieCoreImplicitSkinning.partitionRange(count, workerCount);
            const batchId: number = nextBatchId++;
            Atomics.store(control, CTRL_FAILED, 0);
            Atomics.store(control, CTRL_PENDING, ranges.length);
            for (let w: number = 0; w < ranges.length; ++w) {
              const range: AutoMovieCoreImplicitSkinning.IWorkRange =
                ranges[w]!;
              postOrPoison(w, {
                type: "sample-wave",
                batchId,
                requests: requests.slice(range.start, range.end),
              });
            }
            waitBatch(ranges.length);
            const replies: ISampleReply[] = drainReplies<ISampleReply>(
              ranges.length,
              batchId,
            );
            const out: (IHumanSkinContactSampleResult | undefined)[] =
              new Array<IHumanSkinContactSampleResult | undefined>(count).fill(
                undefined,
              );
            for (let w: number = 0; w < ranges.length; ++w) {
              const range: AutoMovieCoreImplicitSkinning.IWorkRange =
                ranges[w]!;
              const reply: ISampleReply = replies[w]!;
              for (let i: number = 0; i < reply.results.length; ++i)
                out[range.start + i] = reply.results[i]!;
            }
            return out as IHumanSkinContactSampleResult[];
          },
        );
      } catch (error: unknown) {
        failed = true;
        runError = error;
      } finally {
        if (terminalError === undefined && !closed && !closing) {
          try {
            broadcastAll((batchId: number) => ({
              type: "clear-bake",
              batchId,
            }));
          } catch (error: unknown) {
            cleanupFailed = true;
            cleanupError = error;
          }
        }
      }
      if (failed) throw runError;
      if (cleanupFailed) throw cleanupError;
      return result as T;
    },
  };

  return {
    workerCount,
    runContact<T>(run: (exec: IHumanSkinContactExecutor) => T): T {
      assertUsable();
      ++contactDepth;
      try {
        return run(executor);
      } finally {
        if (--contactDepth === 0) clearSharedGeometryCache();
      }
    },
    async close(): Promise<void> {
      await ensureClosing();
    },
  };
}

const CTRL_PENDING: number = 0;
const CTRL_FAILED: number = 1;
const CTRL_FATAL: number = 3;
const CTRL_CLOSING: number = 4;
const MONITOR_MAX_OLD_GEN_MIB: number = 64;
const DEFAULT_BATCH_TIMEOUT_MS: number = 15 * 60_000;
const WAIT_SLICE_MS: number = 1_000;

interface IWorkerReply {
  readonly ok: boolean;
  readonly batchId?: number;
  readonly error?: string;
}

interface IFitReply extends IWorkerReply {
  readonly fields: readonly (IAutoMovieImplicitRegion | null)[];
}

interface ISampleReply extends IWorkerReply {
  readonly results: readonly IHumanSkinContactSampleResult[];
}

/** Format any thrown value into a concise message string. */
function formatErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** Pack immutable bulk mesh buffers into read-only SharedArrayBuffer views once. */
function packSharedBakeContext(
  context: IHumanSkinContactBakeContext,
  sharedPositions: Float64Array<SharedArrayBuffer>,
  sharedNormals: Float64Array<SharedArrayBuffer> | null,
): IHumanSkinContactBakeContext {
  const sharedIndices: Int32Array<SharedArrayBuffer> | null =
    context.indices === null
      ? null
      : packSharedBufferView(context.indices, "i32");
  const sharedVertexRegions:
    | Int8Array<SharedArrayBuffer>
    | Int32Array<SharedArrayBuffer> =
    context.vertexRegions instanceof Int8Array
      ? packSharedBufferView(context.vertexRegions, "i8")
      : packSharedBufferView(context.vertexRegions, "i32");
  const sharedBoneIndices:
    | Uint16Array<SharedArrayBuffer>
    | Int32Array<SharedArrayBuffer> =
    context.skin.boneIndices instanceof Uint16Array
      ? packSharedBufferView(context.skin.boneIndices, "u16")
      : packSharedBufferView(context.skin.boneIndices, "i32");
  const sharedWeights:
    | Float32Array<SharedArrayBuffer>
    | Float64Array<SharedArrayBuffer> =
    context.skin.weights instanceof Float32Array
      ? packSharedBufferView(context.skin.weights, "f32")
      : packSharedBufferView(context.skin.weights, "f64");
  return {
    ...context,
    positions: sharedPositions,
    normals: sharedNormals,
    indices: sharedIndices,
    vertexRegions: sharedVertexRegions,
    skin: {
      ...context.skin,
      boneIndices: sharedBoneIndices as unknown as Uint16Array,
      weights: sharedWeights as unknown as Float32Array,
    },
  };
}

/** Await the monitor's aggregate `"ready"` handshake for every compute worker. */
function awaitMonitorReady(
  monitor: Worker,
  timeoutMs: number,
): Promise<boolean> {
  return new Promise<boolean>(
    (
      resolve: (ready: boolean) => void,
      reject: (reason: Error) => void,
    ): void => {
      const timer: NodeJS.Timeout = setTimeout((): void => {
        cleanup();
        reject(
          new Error(
            `Contact worker pool did not become ready within ${timeoutMs} ms.`,
          ),
        );
      }, timeoutMs);
      const onMessage = (message: unknown): void => {
        if (typeof message !== "object" || message === null) return;
        const record: { type?: unknown; error?: unknown } = message as {
          type?: unknown;
          error?: unknown;
        };
        if (record.type === "ready") {
          cleanup();
          resolve(true);
        } else if (record.type === "startup-error") {
          cleanup();
          reject(
            new Error(
              typeof record.error === "string"
                ? record.error
                : "Contact worker startup failed.",
            ),
          );
        }
      };
      const onError = (error: unknown): void => {
        cleanup();
        reject(
          error instanceof Error
            ? error
            : new Error(`Contact worker monitor error: ${String(error)}`),
        );
      };
      const onExit = (code: number): void => {
        cleanup();
        reject(
          new Error(
            `Contact worker monitor exited before ready (code ${code}).`,
          ),
        );
      };
      const cleanup = (): void => {
        clearTimeout(timer);
        monitor.off("message", onMessage);
        monitor.off("error", onError);
        monitor.off("exit", onExit);
      };
      monitor.on("message", onMessage);
      monitor.once("error", onError);
      monitor.once("exit", onExit);
    },
  );
}

/** Close all ports and terminate the monitor and every compute worker cleanly. */
async function terminatePool(
  monitor: Worker | undefined,
  isMonitorExited: () => boolean,
  requestPorts: readonly MessagePort[],
  replyPorts: readonly MessagePort[],
  fatalPort: MessagePort,
): Promise<void> {
  let monitorWait: Promise<boolean> | undefined;
  if (monitor !== undefined && !isMonitorExited()) {
    monitorWait = new Promise<boolean>((resolve: (done: boolean) => void): void => {
      const timer: NodeJS.Timeout = setTimeout((): void => {
        cleanup();
        resolve(false);
      }, MONITOR_CLOSE_GRACE_MS);
      const onMessage = (message: unknown): void => {
        if (
          typeof message === "object" &&
          message !== null &&
          (message as { type?: unknown }).type === "closed"
        ) {
          cleanup();
          resolve(true);
        }
      };
      const onExit = (): void => {
        cleanup();
        resolve(true);
      };
      const cleanup = (): void => {
        clearTimeout(timer);
        monitor.off("message", onMessage);
        monitor.off("exit", onExit);
      };
      monitor.on("message", onMessage);
      monitor.once("exit", onExit);
      try {
        monitor.postMessage({ type: "shutdown" });
      } catch {
        cleanup();
        resolve(false);
      }
    });
  }
  for (const port of requestPorts) {
    try {
      port.postMessage({ type: "shutdown" });
    } catch {
      // Port may already be closed during teardown.
    }
    port.close();
  }
  for (const port of replyPorts) port.close();
  fatalPort.close();
  if (monitor === undefined) return;
  if (monitorWait !== undefined) await monitorWait;
  await monitor.terminate();
}

const MONITOR_CLOSE_GRACE_MS: number = 2_000;

/**
 * Tiny unblocked monitor thread spawned via `eval: true` (zero bundle parse)
 * that owns compute worker lifecycles so native or V8 OOM exits immediately
 * wake a main thread blocked in synchronous `Atomics.wait`.
 */
const MONITOR_WORKER_SOURCE: string = [
  `const { parentPort, workerData, Worker } = require("node:worker_threads");`,
  `const control = new Int32Array(workerData.control);`,
  `const CTRL_PENDING = 0;`,
  `const CTRL_FAILED = 1;`,
  `const CTRL_FATAL = 3;`,
  `const CTRL_CLOSING = 4;`,
  `const fatalPort = workerData.fatalPort;`,
  `const workers = [];`,
  `let readyCount = 0;`,
  `let started = false;`,
  `let closing = false;`,
  `function formatError(error) {`,
  `  return error instanceof Error ? (error.stack || error.message) : String(error);`,
  `}`,
  `function isClosing() {`,
  `  return closing || Atomics.load(control, CTRL_CLOSING) !== 0;`,
  `}`,
  `function reportMonitorFatal(reason) {`,
  `  if (isClosing()) return;`,
  `  try { fatalPort.postMessage({ workerId: workerData.workerCount, error: reason }); } catch {}`,
  `  Atomics.compareExchange(control, CTRL_FATAL, 0, workerData.workerCount + 1);`,
  `  Atomics.store(control, CTRL_FAILED, 1);`,
  `  Atomics.store(control, CTRL_PENDING, 0);`,
  `  Atomics.notify(control, CTRL_PENDING);`,
  `}`,
  `const onMonitorException = (error) => {`,
  `  reportMonitorFatal(formatError(error));`,
  `  process.exit(1);`,
  `};`,
  `const onMonitorRejection = (reason) => {`,
  `  reportMonitorFatal(formatError(reason));`,
  `  process.exit(1);`,
  `};`,
  `const onMonitorExit = (code) => {`,
  `  if (!isClosing()) reportMonitorFatal("exited unexpectedly with code " + code);`,
  `};`,
  `process.on("uncaughtException", onMonitorException);`,
  `process.on("unhandledRejection", onMonitorRejection);`,
  `process.on("exit", onMonitorExit);`,
  `function shutdownChildren() {`,
  `  closing = true;`,
  `  process.off("uncaughtException", onMonitorException);`,
  `  process.off("unhandledRejection", onMonitorRejection);`,
  `  process.off("exit", onMonitorExit);`,
  `  return Promise.all(workers.map((worker) => worker.terminate().catch(() => undefined)));`,
  `}`,
  `function reportRuntimeFatal(workerId, reason) {`,
  `  if (isClosing()) return;`,
  `  try { fatalPort.postMessage({ workerId, error: reason }); } catch {}`,
  `  Atomics.compareExchange(control, CTRL_FATAL, 0, workerId + 1);`,
  `  Atomics.store(control, CTRL_FAILED, 1);`,
  `  Atomics.store(control, CTRL_PENDING, 0);`,
  `  Atomics.notify(control, CTRL_PENDING);`,
  `}`,
  `function failStartup(reason) {`,
  `  if (isClosing()) return;`,
  `  shutdownChildren().finally(() => {`,
  `    try { parentPort.postMessage({ type: "startup-error", error: reason }); } catch {}`,
  `    fatalPort.close();`,
  `    parentPort.close();`,
  `  });`,
  `}`,
  `parentPort.on("message", (message) => {`,
  `  if (message && message.type === "shutdown") {`,
  `    shutdownChildren().finally(() => {`,
  `      try { parentPort.postMessage({ type: "closed" }); } catch {}`,
  `      fatalPort.close();`,
  `      parentPort.close();`,
  `    });`,
  `  }`,
  `});`,
  `try {`,
  `  for (let w = 0; w < workerData.workerCount; ++w) {`,
  `    const requestPort = workerData.requestPorts[w];`,
  `    const replyPort = workerData.replyPorts[w];`,
  `    const worker = new Worker(workerData.workerScript, {`,
  `      eval: workerData.eval === true,`,
  `      execArgv: [],`,
  `      ...(workerData.resourceLimits ? { resourceLimits: workerData.resourceLimits } : {}),`,
  `      workerData: {`,
  `        kind: "automovie-human-contact-worker",`,
  `        workerId: w,`,
  `        control: workerData.control,`,
  `        requestPort,`,
  `        replyPort,`,
  `      },`,
  `      transferList: [requestPort, replyPort],`,
  `    });`,
  `    worker.on("message", (msg) => {`,
  `      if (!started && !isClosing() && typeof msg === "object" && msg !== null && msg.type === "ready") {`,
  `        if (++readyCount === workerData.workerCount) {`,
  `          started = true;`,
  `          parentPort.postMessage({ type: "ready" });`,
  `        }`,
  `      }`,
  `    });`,
  `    worker.on("error", (error) => {`,
  `      if (isClosing()) return;`,
  `      const text = formatError(error);`,
  `      if (!started) failStartup("Contact worker " + w + " error: " + text);`,
  `      else reportRuntimeFatal(w, text);`,
  `    });`,
  `    worker.on("exit", (code) => {`,
  `      if (isClosing()) return;`,
  `      if (!started) failStartup("Contact worker " + w + " exited before ready (code " + code + ").");`,
  `      else reportRuntimeFatal(w, "exited unexpectedly with code " + code);`,
  `    });`,
  `    workers.push(worker);`,
  `  }`,
  `} catch (error) {`,
  `  failStartup(formatError(error));`,
  `}`,
].join("\n");
