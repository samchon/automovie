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
import type { IHumanSkinContactFieldTask } from "./IHumanSkinContactFieldTask";
import type { IHumanSkinContactFitInput } from "./IHumanSkinContactFitInput";
import type { IHumanSkinContactSampleRequest } from "./IHumanSkinContactSampleRequest";
import type { IHumanSkinContactSampleResult } from "./IHumanSkinContactSampleResult";
import type { IHumanSkinContactWorkerDispatch } from "./IHumanSkinContactWorkerDispatch";
import type { IHumanSkinContactWorkerJoin } from "./IHumanSkinContactWorkerJoin";
import type { IHumanSkinContactWorkerPool } from "./IHumanSkinContactWorkerPool";
import type { IHumanSkinContactWorkerPoolOptions } from "./IHumanSkinContactWorkerPoolOptions";
import type { IHumanSkinContactWorkerPoolProfile } from "./IHumanSkinContactWorkerPoolProfile";
import type { IHumanSkinContactWorkerStats } from "./IHumanSkinContactWorkerStats";
import { checkHumanSkinContactBatch } from "./checkHumanSkinContactBatch";
import { packSharedBufferView } from "./packSharedBufferView";
import type { IClearBakeRequest } from "./worker-protocol/IClearBakeRequest";
import type { IFitQueueReply } from "./worker-protocol/IFitQueueReply";
import type { IFitQueueRequest } from "./worker-protocol/IFitQueueRequest";
import type { IFitReply } from "./worker-protocol/IFitReply";
import type { IInitBakeRequest } from "./worker-protocol/IInitBakeRequest";
import type { IPiecesReply } from "./worker-protocol/IPiecesReply";
import type { IQueuedFieldTask } from "./worker-protocol/IQueuedFieldTask";
import type { ISampleReply } from "./worker-protocol/ISampleReply";
import type { IWorkerReply } from "./worker-protocol/IWorkerReply";
import type { IWorkerRequest } from "./worker-protocol/IWorkerRequest";

/**
 * Create a deterministic `worker_threads` pool (with a zero-thread synchronous
 * fallback when `workerCount === 0`) for self-contact field fitting and hinge
 * baking.
 *
 * Immutable bulk mesh arrays (`positions`, `normals`, `indices`,
 * `vertexRegions`, `boneIndices`, `weights`) are packed once into
 * `SharedArrayBuffer`-backed typed views and shared read-only across every
 * worker. Small fits use contiguous ranges and larger fits use a shared
 * queue. Each joint retains its home worker across sample waves. Detached
 * pieces only wait for the lanes receiving their groups. Each batch waits
 * via `Atomics.wait`, drains replies via `receiveMessageOnPort`, checks a
 * monotonic `batchId` and restores the original input order.
 *
 * A worker crash, unexpected worker exit, batch timeout or reply
 * protocol desynchronization transitions the pool into a terminal failed state,
 * starts worker termination, rejects all subsequent reuse, and keeps `close()`
 * effective and idempotent. A rejected dispatch result is an ordinary task
 * refusal and leaves a drained pool reusable. A malformed successful reply
 * violates the worker protocol and invalidates the pool.
 *
 * Cancellation is cooperative. The Human dispatcher stops before starting
 * another field, sample or detached piece. An active computation can finish
 * and is joined under the same batch timeout before releasing its inputs.
 * If caller work and its join or cleanup both fail, the aggregate preserves
 * the first observed failure followed by the secondary failure.
 */
export async function createHumanSkinContactWorkerPool(
  options: IHumanSkinContactWorkerPoolOptions,
): Promise<IHumanSkinContactWorkerPool> {
  const profile: IHumanSkinContactWorkerPoolProfile | undefined =
    options.profile;
  let bakeState: "ready" | "active" | "dirty" = "ready";
  function withBakeCleanup<T>(run: () => T, clear: (retry: boolean) => void): T {
    // A rejected release may leave a bound evaluator. Require a successful
    // reset before installing another generation, even on the fallback.
    if (bakeState === "active") throw new Error("A bake context is already active.");
    if (bakeState === "dirty") clear(true);
    bakeState = "active";
    let result: T;
    try {
      result = run();
    } catch (error) {
      bakeState = "dirty";
      try {
        clear(false);
        bakeState = "ready";
      } catch (cleanup) {
        throw new AggregateError(
          [error, cleanup],
          "Contact baking and context cleanup both failed.",
        );
      }
      throw error;
    }
    bakeState = "dirty";
    clear(false);
    bakeState = "ready";
    return result;
  }
  const workerCount: number = Math.max(
    0,
    Math.min(MAX_POOL_WORKERS, Math.floor(options.workerCount)),
  );
  const spawnStart: number =
    profile === undefined || workerCount !== 0 ? 0 : performance.now();
  if (profile !== undefined) {
    profile.workerCount = workerCount;
    profile.deferReady =
      (options.deferReady === true || options.deferSpawn === true) &&
      workerCount >= 1;
    profile.perWorker.length = 0;
    for (let w: number = 0; w < workerCount; ++w)
      profile.perWorker.push({
        workerId: w,
        fitTasks: 0,
        sampleRequests: 0,
        distinctJobs: [],
        distinctJobsTruncated: false,
        transferableBuffers: 0,
      });
  }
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
        duringFit?: () => void,
      ): (IAutoMovieImplicitRegion | null)[] {
        assertOpen();
        duringFit?.();
        const start: number = profile === undefined ? 0 : performance.now();
        try {
          return checkHumanSkinContactBatch(
            "fit-regions",
            input.tasks.length,
            dispatch.fitRegions(input),
          );
        } finally {
          if (profile !== undefined) {
            profile.fitRegions.calls += 1;
            profile.fitRegions.items += input.tasks.length;
            profile.fitRegions.totalMs += Math.max(0, performance.now() - start);
          }
        }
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
        return withBakeCleanup(
          (): T => {
            const start: number = profile === undefined ? 0 : performance.now();
            try {
              dispatch.initBake(context);
            } finally {
              if (profile !== undefined) {
                profile.initBake.calls += 1;
                profile.initBake.totalMs += Math.max(0, performance.now() - start);
              }
            }
            return run(
              (
                requests: readonly IHumanSkinContactSampleRequest[],
              ): IHumanSkinContactSampleResult[] => {
                assertOpen();
                const waveStart: number = profile === undefined ? 0 : performance.now();
                try {
                  return checkHumanSkinContactBatch(
                    "sample-wave",
                    requests.length,
                    dispatch.sampleWave(requests),
                  );
                } finally {
                  if (profile !== undefined) {
                    recordWaveBounds(profile, requests.length);
                    profile.sampleWaves.calls += 1;
                    profile.sampleWaves.items += requests.length;
                    profile.sampleWaves.totalMs += Math.max(
                      0,
                      performance.now() - waveStart,
                    );
                  }
                }
              },
            );
          },
          (retry: boolean): void => {
            if (profile === undefined) return dispatch.clearBake();
            const release = retry ? profile.retryClearBake : profile.clearBake;
            const clearStart: number = performance.now();
            try {
              dispatch.clearBake();
            } finally {
              release.calls += 1;
              release.totalMs += Math.max(
                0,
                performance.now() - clearStart,
              );
            }
          },
        );
      },
    };
    if (profile !== undefined)
      profile.spawnMs += Math.max(0, performance.now() - spawnStart);
    return {
      workerCount: 0,
      runContact<T>(run: (exec: IHumanSkinContactExecutor) => T): T {
        assertOpen();
        return run(executor);
      },
      close: async (): Promise<void> => {
        const closeStart: number =
          profile === undefined ? 0 : performance.now();
        closedSync = true;
        if (profile !== undefined)
          profile.closeMs += Math.max(0, performance.now() - closeStart);
      },
    };
  }

  const timeoutMs: number = options.timeoutMs ?? DEFAULT_BATCH_TIMEOUT_MS;
  const startupTimeoutMs: number = options.startupTimeoutMs ?? timeoutMs;
  const control: Int32Array<SharedArrayBuffer> = new Int32Array(
    new SharedArrayBuffer(24),
  );
  const requestPorts: MessagePort[] = [];
  const replyPorts: MessagePort[] = [];
  const fatalChannel: MessageChannel = new MessageChannel();

  let monitor: Worker | undefined;
  let monitorExited: boolean = false;
  let started: boolean = false;
  let ready: boolean = false;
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
  let lastSharedIndicesSource: ArrayLike<number> | undefined;
  let lastSharedIndices: Int32Array<SharedArrayBuffer> | undefined;
  let lastSharedVertexRegionsSource: ArrayLike<number> | undefined;
  let lastSharedVertexRegions:
    | Int8Array<SharedArrayBuffer>
    | Int32Array<SharedArrayBuffer>
    | undefined;
  let lastSharedBoneIndicesSource: ArrayLike<number> | undefined;
  let lastSharedBoneIndices:
    | Uint16Array<SharedArrayBuffer>
    | Int32Array<SharedArrayBuffer>
    | undefined;
  let lastSharedWeightsSource: ArrayLike<number> | undefined;
  let lastSharedWeights:
    | Float32Array<SharedArrayBuffer>
    | Float64Array<SharedArrayBuffer>
    | undefined;

  function clearSharedGeometryCache(): void {
    lastSharedPositionsSource = undefined;
    lastSharedPositions = undefined;
    lastSharedNormalsSource = undefined;
    lastSharedNormals = undefined;
    lastSharedIndicesSource = undefined;
    lastSharedIndices = undefined;
    lastSharedVertexRegionsSource = undefined;
    lastSharedVertexRegions = undefined;
    lastSharedBoneIndicesSource = undefined;
    lastSharedBoneIndices = undefined;
    lastSharedWeightsSource = undefined;
    lastSharedWeights = undefined;
  }

  function ensureClosing(): Promise<void> {
    // Publish closing state atomically before notifying monitor or workers
    // (pbrt-v3 ParallelCleanup 13d871faae88; godot WorkerThreadPool::finish
    // 7c97c297793c) so orderly teardown exits never race into CTRL_FATAL.
    Atomics.store(control, CTRL_CLOSING, 1);
    closing = true;
    closed = true;
    clearSharedGeometryCache();
    if (!started) {
      try {
        fatalChannel.port1.close();
      } catch {
        // Ignore already-closed port.
      }
      try {
        fatalChannel.port2.close();
      } catch {
        // Ignore already-closed port.
      }
      closePromise ??= Promise.resolve();
      return closePromise;
    }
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
    Atomics.notify(control, CTRL_READY);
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
    if (chosen !== undefined && chosen.startsWith("Contact worker "))
      return new Error(chosen);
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

  let workingOnCaller: boolean = false;
  function assertUsable(): void {
    if (workingOnCaller)
      throw new Error("Contact field workers are already in use.");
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

  function ensureStarted(): void {
    if (started || closed || closing || terminalError !== undefined) return;
    const localSpawnStart: number =
      profile === undefined ? 0 : performance.now();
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
    started = true;
    if (profile !== undefined)
      profile.spawnMs += Math.max(0, performance.now() - localSpawnStart);
  }

  try {
    if (options.deferSpawn !== true) {
      ensureStarted();
      if (options.deferReady === true) {
        if (terminalError !== undefined) throw terminalError;
      } else {
        await awaitMonitorReady(monitor!, startupTimeoutMs);
        ready = true;
        if (terminalError !== undefined) throw terminalError;
      }
    }
  } catch (error: unknown) {
    started = true;
    await ensureClosing();
    throw error;
  }

  // A piece batch uses the first lanes. A later contact batch needs all lanes.
  function waitReady(count: number = workerCount): void {
    if (ready) return;
    assertUsable();
    if (!started) {
      try {
        ensureStarted();
      } catch (spawnError: unknown) {
        throw poison(
          spawnError instanceof Error
            ? spawnError
            : new Error(String(spawnError)),
        );
      }
    }
    const waitStart: number = profile === undefined ? 0 : performance.now();
    try {
      const required: number = (1 << count) - 1;
      if ((Atomics.load(control, CTRL_READY) & required) === required) {
        const fatalNow: Error | undefined = readFatalWorkerError();
        if (fatalNow !== undefined) throw poison(fatalNow);
        ready = count === workerCount;
        return;
      }
      const deadline: number = Date.now() + startupTimeoutMs;
      for (;;) {
        if (terminalError !== undefined) throw terminalError;
        const fatalBefore: Error | undefined = readFatalWorkerError();
        if (fatalBefore !== undefined) throw poison(fatalBefore);
        const current: number = Atomics.load(control, CTRL_READY);
        if ((current & required) === required) break;
        const budget: number = deadline - Date.now();
        if (budget <= 0) {
          throw poison(
            new Error(
              `Contact worker pool did not become ready within ${startupTimeoutMs} ms.`,
            ),
          );
        }
        const status: "ok" | "not-equal" | "timed-out" = Atomics.wait(
          control,
          CTRL_READY,
          current,
          Math.min(budget, WAIT_SLICE_MS),
        );
        if (terminalError !== undefined) throw terminalError;
        const fatalAfter: Error | undefined = readFatalWorkerError();
        if (fatalAfter !== undefined) throw poison(fatalAfter);
        if (status === "timed-out" && Date.now() >= deadline) {
          throw poison(
            new Error(
              `Contact worker pool did not become ready within ${startupTimeoutMs} ms.`,
            ),
          );
        }
      }
      const fatalDone: Error | undefined = readFatalWorkerError();
      if (fatalDone !== undefined) throw poison(fatalDone);
      if (terminalError !== undefined) throw terminalError;
      ready = count === workerCount;
    } finally {
      if (profile !== undefined) {
        const end: number = performance.now();
        profile.readyWaitMs += Math.max(0, end - waitStart);
        recordJoin("ready", waitStart, end);
      }
    }
  }

  function recordJoin(
    type: IHumanSkinContactWorkerJoin["type"],
    startMs: number,
    endMs: number,
  ): void {
    if (profile?.joins === undefined) return;
    if (profile.joins.length >= 8192) {
      profile.truncated = true;
      profile.joinsTruncated = true;
    } else profile.joins.push({ type, startMs, endMs });
  }

  function joinBatch(
    active: number,
    type: IHumanSkinContactWorkerJoin["type"],
    target?: { waitMs: number },
  ): void {
    if (profile === undefined) return waitBatch(active);
    const startMs: number = performance.now();
    try {
      waitBatch(active);
    } finally {
      const endMs: number = performance.now();
      const elapsed: number = Math.max(0, endMs - startMs);
      if (type === "pieces") profile.pieceWaitMs += elapsed;
      else if (type === "failedOverlap") profile.failedOverlapWaitMs += elapsed;
      else if (target !== undefined) target.waitMs += elapsed;
      recordJoin(type, startMs, endMs);
    }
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

  function drainWorkerReplies<R extends IWorkerReply>(
    workerIds: readonly number[],
    expectedBatchId: number,
  ): R[] {
    if (profile?.joins === undefined)
      return collectReplies<R>(workerIds, expectedBatchId);
    const start: number = performance.now();
    try {
      return collectReplies<R>(workerIds, expectedBatchId);
    } finally {
      recordJoin("drain", start, performance.now());
    }
  }

  function collectReplies<R extends IWorkerReply>(
    workerIds: readonly number[],
    expectedBatchId: number,
  ): R[] {
    const replies: R[] = new Array<R>(workerIds.length);
    let firstTaskError: Error | undefined;
    let firstProtocolError: Error | undefined;
    for (let i: number = 0; i < workerIds.length; ++i) {
      const w: number = workerIds[i]!;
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
      replies[i] = reply;
    }
    if (firstProtocolError !== undefined) throw poison(firstProtocolError);
    if (firstTaskError !== undefined) throw firstTaskError;
    return replies;
  }

  function drainReplies<R extends IWorkerReply>(
    count: number,
    expectedBatchId: number,
  ): R[] {
    const ids: number[] = new Array<number>(count);
    for (let w: number = 0; w < count; ++w) ids[w] = w;
    return drainWorkerReplies<R>(ids, expectedBatchId);
  }

  function pending(): boolean {
    return Atomics.load(control, CTRL_PENDING) > 0;
  }

  // Give the caller independent work until the last reply is ready. Even
  // when it fails, drain this batch before reusing its control word.
  function overlap(
    work: ((pending: () => boolean) => void) | undefined,
    batch: number,
    active: number,
    ids?: readonly number[],
  ): void {
    if (work !== undefined)
      runAlongside(work, batch, active, "failedOverlap", ids);
  }

  function runAlongside<T>(
    work: (pending: () => boolean) => T,
    batch: number,
    active: number,
    failureJoin: "pieces" | "failedOverlap",
    ids?: readonly number[],
  ): T {
    workingOnCaller = true;
    try {
      return work(pending);
    } catch (error) {
      // Stop new claims. Each active lane still publishes one reply before
      // decrementing pending, even when it completed only part of a group.
      Atomics.store(control, CTRL_FAILED, 1);
      Atomics.notify(control, CTRL_FAILED);
      try {
        joinBatch(active, failureJoin);
        if (ids === undefined) drainReplies<IWorkerReply>(active, batch);
        else drainWorkerReplies<IWorkerReply>(ids, batch);
      } catch (join) {
        throw new AggregateError(
          [error, join],
          "Caller preparation and contact worker batch both failed.",
        );
      }
      throw error;
    } finally {
      workingOnCaller = false;
    }
  }

  function postOrPoison(workerIndex: number, message: IWorkerRequest): void {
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
    const packStart: number = profile === undefined ? 0 : performance.now();
    const packed: Float64Array<SharedArrayBuffer> = packSharedBufferView(
      positions,
      "f64",
    );
    if (profile !== undefined)
      profile.sharedPackMs += Math.max(0, performance.now() - packStart);
    lastSharedPositionsSource = positions;
    lastSharedPositions = packed;
    return packed;
  }

  function sharedNormalsFor(
    normals: ArrayLike<number>,
  ): Float64Array<SharedArrayBuffer> {
    if (lastSharedNormalsSource === normals && lastSharedNormals !== undefined)
      return lastSharedNormals;
    const packStart: number = profile === undefined ? 0 : performance.now();
    const packed: Float64Array<SharedArrayBuffer> = packSharedBufferView(
      normals,
      "f64",
    );
    if (profile !== undefined)
      profile.sharedPackMs += Math.max(0, performance.now() - packStart);
    lastSharedNormalsSource = normals;
    lastSharedNormals = packed;
    return packed;
  }

  function sharedIndicesFor(
    indices: ArrayLike<number>,
  ): Int32Array<SharedArrayBuffer> {
    if (lastSharedIndicesSource === indices && lastSharedIndices !== undefined)
      return lastSharedIndices;
    const packStart: number = profile === undefined ? 0 : performance.now();
    const packed: Int32Array<SharedArrayBuffer> = packSharedBufferView(
      indices,
      "i32",
    );
    if (profile !== undefined)
      profile.sharedPackMs += Math.max(0, performance.now() - packStart);
    lastSharedIndicesSource = indices;
    lastSharedIndices = packed;
    return packed;
  }

  function sharedVertexRegionsFor(
    vertexRegions: ArrayLike<number>,
  ): Int8Array<SharedArrayBuffer> | Int32Array<SharedArrayBuffer> {
    if (
      lastSharedVertexRegionsSource === vertexRegions &&
      lastSharedVertexRegions !== undefined
    )
      return lastSharedVertexRegions;
    const packStart: number = profile === undefined ? 0 : performance.now();
    const packed: Int8Array<SharedArrayBuffer> | Int32Array<SharedArrayBuffer> =
      vertexRegions instanceof Int8Array
        ? packSharedBufferView(vertexRegions, "i8")
        : packSharedBufferView(vertexRegions, "i32");
    if (profile !== undefined)
      profile.sharedPackMs += Math.max(0, performance.now() - packStart);
    lastSharedVertexRegionsSource = vertexRegions;
    lastSharedVertexRegions = packed;
    return packed;
  }

  function sharedBoneIndicesFor(
    boneIndices: ArrayLike<number>,
  ): Uint16Array<SharedArrayBuffer> | Int32Array<SharedArrayBuffer> {
    if (
      lastSharedBoneIndicesSource === boneIndices &&
      lastSharedBoneIndices !== undefined
    )
      return lastSharedBoneIndices;
    const packStart: number = profile === undefined ? 0 : performance.now();
    const packed:
      | Uint16Array<SharedArrayBuffer>
      | Int32Array<SharedArrayBuffer> =
      boneIndices instanceof Uint16Array
        ? packSharedBufferView(boneIndices, "u16")
        : packSharedBufferView(boneIndices, "i32");
    if (profile !== undefined)
      profile.sharedPackMs += Math.max(0, performance.now() - packStart);
    lastSharedBoneIndicesSource = boneIndices;
    lastSharedBoneIndices = packed;
    return packed;
  }

  function sharedWeightsFor(
    weights: ArrayLike<number>,
  ): Float32Array<SharedArrayBuffer> | Float64Array<SharedArrayBuffer> {
    if (lastSharedWeightsSource === weights && lastSharedWeights !== undefined)
      return lastSharedWeights;
    const packStart: number = profile === undefined ? 0 : performance.now();
    const packed:
      | Float32Array<SharedArrayBuffer>
      | Float64Array<SharedArrayBuffer> =
      weights instanceof Float32Array
        ? packSharedBufferView(weights, "f32")
        : packSharedBufferView(weights, "f64");
    if (profile !== undefined)
      profile.sharedPackMs += Math.max(0, performance.now() - packStart);
    lastSharedWeightsSource = weights;
    lastSharedWeights = packed;
    return packed;
  }

  // Keep the previous owner count until cleanup succeeds. A failed clear
  // must be retried on that exact prefix before installing a smaller bake.
  let boundLanes: number = 0;
  function broadcastBake(
    buildMessage: (batchId: number) => IInitBakeRequest | IClearBakeRequest,
    broadcastProfile?: { calls: number; totalMs: number; waitMs: number },
    type: "broadcast" | "retryClear" = "broadcast",
  ): void {
    const start: number =
      broadcastProfile === undefined ? 0 : performance.now();
    assertUsable();
    try {
      const batchId: number = nextBatchId++;
      Atomics.store(control, CTRL_FAILED, 0);
      Atomics.store(control, CTRL_PENDING, boundLanes);
      const message: IWorkerRequest = buildMessage(batchId);
      for (let w: number = 0; w < boundLanes; ++w) postOrPoison(w, message);
      joinBatch(boundLanes, type, broadcastProfile);
      drainReplies<IWorkerReply>(boundLanes, batchId);
    } finally {
      if (broadcastProfile !== undefined) {
        broadcastProfile.calls += 1;
        broadcastProfile.totalMs += Math.max(0, performance.now() - start);
      }
    }
  }

  const executor: IHumanSkinContactExecutor = {
    fitRegions(
      input: IHumanSkinContactFitInput,
      duringFit?: (pending?: () => boolean) => void,
    ): (IAutoMovieImplicitRegion | null)[] {
      assertUsable();
      waitReady();
      const count: number = input.tasks.length;
      if (count === 0) {
        duringFit?.();
        if (profile !== undefined) profile.fitRegions.calls += 1;
        return [];
      }
      const sharedPositions: Float64Array<SharedArrayBuffer> =
        sharedPositionsFor(input.positions);
      const sharedNormals: Float64Array<SharedArrayBuffer> = sharedNormalsFor(
        input.normals,
      );
      const fitStart: number = profile === undefined ? 0 : performance.now();
      let packExcludedMs: number = 0;
      if (profile !== undefined) {
        profile.fitRegions.calls += 1;
        profile.fitRegions.items += count;
      }
      try {
        if (workerCount > 1 && count > workerCount) {
          if (profile !== undefined) profile.fitRegions.queueBatches += 1;
          // Longest-processing-time order (`samples` desc, `vertices.length` desc)
          // with lock-free atomic claiming (Godot WorkerThreadPool 7c97c297793c
          // L97-117; pbrt-v3 ParallelFor 13d871faae88 L207-238) balances O(S^3)
          // HRBF fits across workers while scattering replies by original index.
          const order: number[] = new Array<number>(count);
          for (let i: number = 0; i < count; ++i) order[i] = i;
          order.sort((a: number, b: number): number => {
            const ta: IHumanSkinContactFieldTask = input.tasks[a]!;
            const tb: IHumanSkinContactFieldTask = input.tasks[b]!;
            return (
              tb.samples - ta.samples ||
              tb.vertices.length - ta.vertices.length ||
              a - b
            );
          });
          const vertexPackStart: number =
            profile === undefined ? 0 : performance.now();
          let totalVertices: number = 0;
          for (let i: number = 0; i < count; ++i)
            totalVertices += input.tasks[i]!.vertices.length;
          const sharedVertices: Int32Array<SharedArrayBuffer> = new Int32Array(
            new SharedArrayBuffer(totalVertices * 4),
          );
          const queuedTasks: IQueuedFieldTask[] = new Array<IQueuedFieldTask>(
            count,
          );
          let cursor: number = 0;
          for (let slot: number = 0; slot < count; ++slot) {
            const index: number = order[slot]!;
            const task: IHumanSkinContactFieldTask = input.tasks[index]!;
            const vertexStart: number = cursor;
            sharedVertices.set(task.vertices, vertexStart);
            cursor += task.vertices.length;
            queuedTasks[slot] = {
              index,
              region: task.region,
              vertexStart,
              vertexEnd: cursor,
              segment: task.segment,
              joined: task.joined,
              samples: task.samples,
            };
          }
          if (profile !== undefined) {
            packExcludedMs = Math.max(0, performance.now() - vertexPackStart);
            profile.sharedPackMs += packExcludedMs;
          }
          const batchId: number = nextBatchId++;
          Atomics.store(control, CTRL_FAILED, 0);
          Atomics.store(control, CTRL_NEXT_TASK, 0);
          Atomics.store(control, CTRL_PENDING, workerCount);
          const message: IFitQueueRequest = {
            type: "fit-regions-queue",
            batchId,
            positions: sharedPositions,
            normals: sharedNormals,
            vertices: sharedVertices,
            tasks: queuedTasks,
          };
          for (let w: number = 0; w < workerCount; ++w)
            postOrPoison(w, message);
          overlap(duringFit, batchId, workerCount);
          joinBatch(workerCount, "fit", profile?.fitRegions);
          const drainStart: number =
            profile === undefined ? 0 : performance.now();
          try {
            const replies: IFitQueueReply[] = drainReplies<IFitQueueReply>(
              workerCount,
              batchId,
            );
            const out: (IAutoMovieImplicitRegion | null | undefined)[] =
              new Array<IAutoMovieImplicitRegion | null | undefined>(
                count,
              ).fill(undefined);
            let received: number = 0;
            for (let w: number = 0; w < workerCount; ++w) {
              const items: IFitQueueReply["items"] = replies[w]!.items;
              if (profile !== undefined)
                profile.perWorker[w]!.fitTasks += items.length;
              for (const item of items) {
                if (
                  !Number.isInteger(item.index) ||
                  item.index < 0 ||
                  item.index >= count ||
                  item.field === undefined ||
                  out[item.index] !== undefined
                ) {
                  throw poison(
                    new Error(
                      `Contact worker ${w} returned invalid fit-regions index ${item.index}.`,
                    ),
                  );
                }
                out[item.index] = item.field;
                ++received;
              }
            }
            if (received !== count) {
              throw poison(
                new Error(
                  `Contact worker pool received ${received}/${count} fit-regions results.`,
                ),
              );
            }
            return out as (IAutoMovieImplicitRegion | null)[];
          } finally {
            if (profile !== undefined)
              profile.fitRegions.drainMs += Math.max(
                0,
                performance.now() - drainStart,
              );
          }
        }
        if (profile !== undefined) profile.fitRegions.sliceBatches += 1;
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
        overlap(duringFit, batchId, ranges.length);
        joinBatch(ranges.length, "fit", profile?.fitRegions);
        const drainStart: number =
          profile === undefined ? 0 : performance.now();
        try {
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
            if (reply.fields.length !== range.end - range.start)
              throw poison(new Error(`Invalid fit-regions count from worker ${w}.`));
            if (profile !== undefined)
              profile.perWorker[w]!.fitTasks += reply.fields.length;
            for (let i: number = 0; i < reply.fields.length; ++i) {
              if (reply.fields[i] === undefined)
                throw poison(new Error(`Missing fit-regions result from worker ${w}.`));
              out[range.start + i] = reply.fields[i]!;
            }
          }
          return out;
        } finally {
          if (profile !== undefined)
            profile.fitRegions.drainMs += Math.max(
              0,
              performance.now() - drainStart,
            );
        }
      } finally {
        if (profile !== undefined)
          profile.fitRegions.totalMs += Math.max(
            0,
            performance.now() - fitStart - packExcludedMs,
          );
      }
    },

    withBakeContext<T>(
      context: IHumanSkinContactBakeContext,
      run: (
        sampleWave: (
          requests: readonly IHumanSkinContactSampleRequest[],
        ) => IHumanSkinContactSampleResult[],
      ) => T,
      duringWave?: (pending: () => boolean) => void,
    ): T {
      assertUsable();
      waitReady();
      const sharedPos: Float64Array<SharedArrayBuffer> = sharedPositionsFor(
        context.positions,
      );
      const sharedNorm: Float64Array<SharedArrayBuffer> | null =
        context.normals === null ? null : sharedNormalsFor(context.normals);
      const sharedContext: IHumanSkinContactBakeContext = {
        ...context,
        positions: sharedPos,
        normals: sharedNorm,
        indices:
          context.indices === null ? null : sharedIndicesFor(context.indices),
        vertexRegions: sharedVertexRegionsFor(context.vertexRegions),
        skin: {
          ...context.skin,
          boneIndices: sharedBoneIndicesFor(
            context.skin.boneIndices,
          ) as unknown as Uint16Array,
          weights: sharedWeightsFor(
            context.skin.weights,
          ) as unknown as Float32Array,
        },
      };
      return withBakeCleanup((): T => {
        // Dense job indices map to lane index modulo the pool size. A
        // dispatcher without a job table can supply arbitrary indices.
        boundLanes = context.jobs.length === 0
          ? workerCount
          : Math.min(context.jobs.length, workerCount);
        broadcastBake(
          (batchId: number): IInitBakeRequest => ({
            type: "init-bake",
            batchId,
            context: sharedContext,
          }),
          profile?.initBake,
        );
        return run(
          (
            requests: readonly IHumanSkinContactSampleRequest[],
          ): IHumanSkinContactSampleResult[] => {
            assertUsable();
            const count: number = requests.length;
            if (count === 0) {
              if (profile !== undefined) profile.sampleWaves.calls += 1;
              return [];
            }
            const waveStart: number =
              profile === undefined ? 0 : performance.now();
            if (profile !== undefined) {
              recordWaveBounds(profile, count);
              profile.sampleWaves.calls += 1;
              profile.sampleWaves.items += count;
            }
            try {
              if (boundLanes > 1) {
                if (profile !== undefined)
                  profile.sampleWaves.sliceBatches += 1;
                // Static joint-affine routing (oneTBB affinity_partitioner model):
                // keep each joint's stateful `prepareMeshContact` projector and
                // `restCache` resident on one home worker across all refinement
                // waves while scattering replies bit-identically by request index.
                const buckets: IHumanSkinContactSampleRequest[][] =
                  new Array<IHumanSkinContactSampleRequest[]>(boundLanes);
                const bucketIndices: number[][] = new Array<number[]>(
                  boundLanes,
                );
                for (let w: number = 0; w < boundLanes; ++w) {
                  buckets[w] = [];
                  bucketIndices[w] = [];
                }
                for (let i: number = 0; i < count; ++i) {
                  const req: IHumanSkinContactSampleRequest = requests[i]!;
                  const w: number =
                    ((req.jobIndex % boundLanes) + boundLanes) % boundLanes;
                  buckets[w]!.push(req);
                  bucketIndices[w]!.push(i);
                }
                const activeWorkers: number[] = [];
                for (let w: number = 0; w < boundLanes; ++w)
                  if (buckets[w]!.length > 0) activeWorkers.push(w);
                const batchId: number = nextBatchId++;
                Atomics.store(control, CTRL_FAILED, 0);
                Atomics.store(control, CTRL_PENDING, activeWorkers.length);
                for (let i: number = 0; i < activeWorkers.length; ++i) {
                  const w: number = activeWorkers[i]!;
                  postOrPoison(
                    w,
                    profile === undefined
                      ? {
                          type: "sample-wave",
                          batchId,
                          requests: buckets[w]!,
                        }
                      : {
                          type: "sample-wave",
                          batchId,
                          requests: buckets[w]!,
                          profile: true,
                        },
                  );
                }
                overlap(duringWave, batchId, activeWorkers.length, activeWorkers);
                joinBatch(activeWorkers.length, "sample", profile?.sampleWaves);
                const drainStart: number =
                  profile === undefined ? 0 : performance.now();
                try {
                  const replies: ISampleReply[] =
                    drainWorkerReplies<ISampleReply>(activeWorkers, batchId);
                  const out: (IHumanSkinContactSampleResult | undefined)[] =
                    new Array<IHumanSkinContactSampleResult | undefined>(
                      count,
                    ).fill(undefined);
                  let received: number = 0;
                  for (let i: number = 0; i < activeWorkers.length; ++i) {
                    const w: number = activeWorkers[i]!;
                    const reply: ISampleReply = replies[i]!;
                    const indicesForWorker: number[] = bucketIndices[w]!;
                    if (reply.results.length !== indicesForWorker.length) {
                      throw poison(
                        new Error(
                          `Contact worker ${w} returned ${reply.results.length}/${indicesForWorker.length} sample-wave results.`,
                        ),
                      );
                    }
                    if (profile !== undefined) {
                      const stats: IHumanSkinContactWorkerStats =
                        profile.perWorker[w]!;
                      stats.sampleRequests += reply.results.length;
                      stats.transferableBuffers +=
                        reply.transferredBuffers ?? 0;
                    }
                    for (let k: number = 0; k < reply.results.length; ++k) {
                      if (reply.results[k] === undefined || reply.results[k] === null)
                        throw poison(new Error(`Missing sample-wave result from worker ${w}.`));
                      const origIndex: number = indicesForWorker[k]!;
                      if (profile !== undefined)
                        recordWorkerJob(
                          profile,
                          profile.perWorker[w]!,
                          requests[origIndex]!.jobIndex,
                        );
                      out[origIndex] = reply.results[k]!;
                      ++received;
                    }
                  }
                  if (received !== count) {
                    throw poison(
                      new Error(
                        `Contact worker pool received ${received}/${count} sample-wave results.`,
                      ),
                    );
                  }
                  return out as IHumanSkinContactSampleResult[];
                } finally {
                  if (profile !== undefined)
                    profile.sampleWaves.drainMs += Math.max(
                      0,
                      performance.now() - drainStart,
                    );
                }
              }
              if (profile !== undefined) profile.sampleWaves.sliceBatches += 1;
              // One home lane owns the whole wave. The port clones requests
              // synchronously and hands back a private ordered result array.
              const batchId: number = nextBatchId++;
              Atomics.store(control, CTRL_FAILED, 0);
              Atomics.store(control, CTRL_PENDING, 1);
              postOrPoison(
                0,
                profile === undefined
                  ? { type: "sample-wave", batchId, requests }
                  : { type: "sample-wave", batchId, requests, profile: true },
              );
              overlap(duringWave, batchId, 1);
              joinBatch(1, "sample", profile?.sampleWaves);
              const drainStart: number =
                profile === undefined ? 0 : performance.now();
              try {
                const reply: ISampleReply = drainReplies<ISampleReply>(1, batchId)[0]!;
                if (reply.results.length !== count)
                  throw poison(new Error("Invalid sample-wave count from worker 0."));
                if (profile !== undefined) {
                  const stats: IHumanSkinContactWorkerStats = profile.perWorker[0]!;
                  stats.sampleRequests += count;
                  stats.transferableBuffers += reply.transferredBuffers ?? 0;
                }
                for (let i: number = 0; i < count; ++i) {
                  if (reply.results[i] === undefined || reply.results[i] === null)
                    throw poison(new Error("Missing sample-wave result from worker 0."));
                  if (profile !== undefined)
                    recordWorkerJob(profile, profile.perWorker[0]!, requests[i]!.jobIndex);
                }
                return reply.results;
              } finally {
                if (profile !== undefined)
                  profile.sampleWaves.drainMs += Math.max(
                    0,
                    performance.now() - drainStart,
                  );
              }
            } finally {
              if (profile !== undefined)
                profile.sampleWaves.totalMs += Math.max(
                  0,
                  performance.now() - waveStart,
                );
            }
          },
        );
      }, (retry: boolean): void => {
        if (terminalError !== undefined || closed || closing) return;
        broadcastBake(
          (batchId: number): IClearBakeRequest => ({
            type: "clear-bake",
            batchId,
          }),
          retry ? profile?.retryClearBake : profile?.clearBake,
          retry ? "retryClear" : "broadcast",
        );
      });
    },
  };

  return {
    workerCount,
    prepare(): void {
      if (closed || closing || terminalError !== undefined) return;
      try {
        ensureStarted();
      } catch (spawnError: unknown) {
        poison(
          spawnError instanceof Error
            ? spawnError
            : new Error(String(spawnError)),
        );
      }
    },
    runPieces<T>(
      tasks: readonly unknown[],
      body: () => T,
    ): [T, unknown[]] {
      assertUsable();
      if (tasks.length === 0) return [body(), []];
      const count: number = Math.min(tasks.length, workerCount);
      waitReady(count);
      const batchId: number = nextBatchId++;
      Atomics.store(control, CTRL_FAILED, 0);
      Atomics.store(control, CTRL_PENDING, count);
      // Pair the two heavy arches with separate lanes even on two workers.
      for (let w: number = 0; w < count; ++w) {
        const group: unknown[] = [];
        for (let i: number = w; i < tasks.length; i += count)
          group.push(tasks[i]);
        postOrPoison(w, { type: "pieces", batchId, tasks: group });
      }
      const result: T = runAlongside((): T => body(), batchId, count, "pieces");
      joinBatch(count, "pieces");
      const replies: IPiecesReply[] = drainReplies<IPiecesReply>(count, batchId);
      const pieces: unknown[] = new Array<unknown>(tasks.length);
      for (let w: number = 0; w < count; ++w) {
        const group: readonly unknown[] = replies[w]!.pieces;
        if (group.length !== Math.ceil((tasks.length - w) / count))
          throw poison(new Error("Incomplete detached piece batch."));
        for (let j: number = 0; j < group.length; ++j)
          pieces[w + j * count] = group[j];
      }
      return [result, pieces];
    },
    runContact<T>(run: (exec: IHumanSkinContactExecutor) => T): T {
      assertUsable();
      waitReady();
      ++contactDepth;
      try {
        return run(executor);
      } finally {
        if (--contactDepth === 0) clearSharedGeometryCache();
      }
    },
    async close(): Promise<void> {
      const closeStart: number = profile === undefined ? 0 : performance.now();
      try {
        await ensureClosing();
      } finally {
        if (profile !== undefined)
          profile.closeMs += Math.max(0, performance.now() - closeStart);
      }
    },
  };
}

const CTRL_PENDING: number = 0;
const CTRL_FAILED: number = 1;
const CTRL_READY: number = 2;
const CTRL_FATAL: number = 3;
const CTRL_CLOSING: number = 4;
const CTRL_NEXT_TASK: number = 5;
const MONITOR_MAX_OLD_GEN_MIB: number = 64;
const MAX_POOL_WORKERS: number = 8;
const DEFAULT_BATCH_TIMEOUT_MS: number = 15 * 60_000;
const WAIT_SLICE_MS: number = 1_000;

/** Upper bound on distinct job indices stored per worker in diagnostic telemetry. */
const MAX_TRACKED_DISTINCT_JOBS: number = 64;

/** Update wave request count bounds on an opt-in profile record. */
function recordWaveBounds(
  profile: IHumanSkinContactWorkerPoolProfile,
  count: number,
): void {
  if (count <= 0) return;
  if (count > profile.sampleWaves.maxWaveRequests)
    profile.sampleWaves.maxWaveRequests = count;
  if (
    profile.sampleWaves.minWaveRequests === 0 ||
    count < profile.sampleWaves.minWaveRequests
  )
    profile.sampleWaves.minWaveRequests = count;
}

/** Record one observed `jobIndex` into a worker's sorted bounded list. */
function recordWorkerJob(
  profile: IHumanSkinContactWorkerPoolProfile,
  stats: IHumanSkinContactWorkerStats,
  jobIndex: number,
): void {
  const jobs: number[] = stats.distinctJobs;
  let low: number = 0;
  let high: number = jobs.length;
  while (low < high) {
    const mid: number = (low + high) >> 1;
    if (jobs[mid]! < jobIndex) low = mid + 1;
    else high = mid;
  }
  if (low < jobs.length && jobs[low] === jobIndex) return;
  if (jobs.length >= MAX_TRACKED_DISTINCT_JOBS) {
    stats.distinctJobsTruncated = true;
    profile.truncated = true;
    return;
  }
  jobs.splice(low, 0, jobIndex);
}

/** Format any thrown value into a concise message string. */
function formatErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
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
  `const CTRL_READY = 2;`,
  `const CTRL_FATAL = 3;`,
  `const CTRL_CLOSING = 4;`,
  `const fatalPort = workerData.fatalPort;`,
  `const workers = [];`,
  `const allReady = (1 << workerData.workerCount) - 1;`,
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
  `  Atomics.notify(control, CTRL_READY);`,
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
  `  Atomics.notify(control, CTRL_READY);`,
  `  Atomics.notify(control, CTRL_PENDING);`,
  `}`,
  `function failStartup(reason, workerId) {`,
  `  if (isClosing()) return;`,
  `  try { fatalPort.postMessage({ workerId, error: reason }); } catch {}`,
  `  Atomics.compareExchange(control, CTRL_FATAL, 0, workerId + 1);`,
  `  Atomics.store(control, CTRL_FAILED, 1);`,
  `  Atomics.store(control, CTRL_PENDING, 0);`,
  `  Atomics.notify(control, CTRL_READY);`,
  `  Atomics.notify(control, CTRL_PENDING);`,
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
  `    if (isClosing()) break;`,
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
  `        const lane = 1 << w;`,
  `        const prior = Atomics.or(control, CTRL_READY, lane);`,
  `        if ((prior & lane) !== 0) return;`,
  `        Atomics.notify(control, CTRL_READY);`,
  `        if ((prior | lane) === allReady) {`,
  `          started = true;`,
  `          parentPort.postMessage({ type: "ready" });`,
  `        }`,
  `      }`,
  `    });`,
  `    worker.on("error", (error) => {`,
  `      if (isClosing()) return;`,
  `      const text = formatError(error);`,
  `      if (!started) failStartup("Contact worker " + w + " error: " + text, w);`,
  `      else reportRuntimeFatal(w, text);`,
  `    });`,
  `    worker.on("exit", (code) => {`,
  `      if (isClosing()) return;`,
  `      if (!started) failStartup("Contact worker " + w + " exited before ready (code " + code + ").", w);`,
  `      else reportRuntimeFatal(w, "exited unexpectedly with code " + code);`,
  `    });`,
  `    workers.push(worker);`,
  `  }`,
  `  if (isClosing()) {`,
  `    shutdownChildren().finally(() => {`,
  `      try { parentPort.postMessage({ type: "closed" }); } catch {}`,
  `      fatalPort.close();`,
  `      parentPort.close();`,
  `    });`,
  `  }`,
  `} catch (error) {`,
  `  failStartup(formatError(error), workerData.workerCount);`,
  `}`,
].join("\n");
