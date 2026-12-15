import {
  isMainThread,
  parentPort,
  workerData,
  type MessagePort,
} from "node:worker_threads";

import type { IAutoMovieImplicitRegion } from "@automovie/interface";

import type { IHumanSkinContactBakeContext } from "./IHumanSkinContactBakeContext";
import type { IHumanSkinContactFieldTask } from "./IHumanSkinContactFieldTask";
import type { IHumanSkinContactSampleRequest } from "./IHumanSkinContactSampleRequest";
import type { IHumanSkinContactSampleResult } from "./IHumanSkinContactSampleResult";
import type { IHumanSkinContactWorkerDispatch } from "./IHumanSkinContactWorkerDispatch";

/**
 * Run the deterministic self-contact worker message loop inside a Node
 * `worker_threads` worker.
 *
 * The worker posts its one-time `"ready"` handshake on `parentPort`, then
 * writes every batch reply (tagged with the request's monotonic `batchId`) to
 * its dedicated `replyPort` BEFORE decrementing and notifying
 * `control[CTRL_PENDING]`. Sequential consistency on `Atomics` guarantees the
 * main thread can wake from `Atomics.wait` and drain every reply synchronously
 * via `receiveMessageOnPort` without polling or missing messages.
 */
export function runHumanSkinContactWorker(
  createDispatch: () => IHumanSkinContactWorkerDispatch,
): void {
  if (isMainThread || parentPort === null)
    throw new Error(
      "runHumanSkinContactWorker must execute inside a worker_threads worker.",
    );
  const data: IWorkerBootData = workerData as IWorkerBootData;
  const control: Int32Array = new Int32Array(data.control);
  const requestPort: MessagePort = data.requestPort ?? parentPort;
  const replyPort: MessagePort = data.replyPort;
  const dispatch: IHumanSkinContactWorkerDispatch = createDispatch();

  let shuttingDown: boolean = false;
  let fatalReported: boolean = false;
  let inFlightBatchId: number | null = null;

  function reportFatal(reason: string): void {
    if (
      shuttingDown ||
      fatalReported ||
      Atomics.load(control, CTRL_CLOSING) !== 0
    )
      return;
    fatalReported = true;
    try {
      replyPort.postMessage({
        ok: false,
        ...(inFlightBatchId === null ? {} : { batchId: inFlightBatchId }),
        fatal: true,
        error: reason,
      });
    } catch {
      // Reply port may already be closed during worker teardown.
    }
    Atomics.compareExchange(control, CTRL_FATAL, 0, data.workerId + 1);
    Atomics.store(control, CTRL_FAILED, 1);
    Atomics.store(control, CTRL_PENDING, 0);
    Atomics.notify(control, CTRL_PENDING);
  }

  const onUncaughtException = (error: unknown): void => {
    reportFatal(formatWorkerError(error));
    process.exit(1);
  };
  const onUnhandledRejection = (reason: unknown): void => {
    reportFatal(formatWorkerError(reason));
    process.exit(1);
  };
  const onExit = (code: number): void => {
    if (!shuttingDown)
      reportFatal(`exited unexpectedly with code ${code}`);
  };
  process.on("uncaughtException", onUncaughtException);
  process.on("unhandledRejection", onUnhandledRejection);
  process.on("exit", onExit);

  requestPort.on("message", (message: IWorkerRequest): void => {
    if (message.type === "shutdown") {
      shuttingDown = true;
      process.off("uncaughtException", onUncaughtException);
      process.off("unhandledRejection", onUnhandledRejection);
      process.off("exit", onExit);
      dispatch.clearBake();
      if (requestPort !== parentPort) requestPort.close();
      replyPort.close();
      parentPort!.close();
      return;
    }
    const batchId: number = message.batchId;
    inFlightBatchId = batchId;
    try {
      if (message.type === "fit-regions") {
        const fields: (IAutoMovieImplicitRegion | null)[] = dispatch.fitRegions(
          {
            positions: message.positions,
            normals: message.normals,
            tasks: message.tasks,
          },
        );
        replyPort.postMessage({ ok: true, batchId, fields });
      } else if (message.type === "fit-regions-queue") {
        // Lock-free dynamic claiming (Godot WorkerThreadPool 7c97c297793c L97-117;
        // pbrt-v3 ParallelFor 13d871faae88 L207-238) over LPT-ordered region tasks
        // keeps workers saturated despite 244x O(S^3) HRBF cost spread while
        // preserving exact index-scattered bit identity.
        const items: {
          readonly index: number;
          readonly field: IAutoMovieImplicitRegion | null;
        }[] = [];
        const total: number = message.tasks.length;
        const singleTask: {
          region: number;
          vertices: Int32Array;
          segment: readonly number[] | null;
          joined: readonly [boolean, boolean];
          samples: number;
        } = {
          region: 0,
          vertices: EMPTY_I32,
          segment: null,
          joined: [false, false],
          samples: 0,
        };
        const singleTasks: [IHumanSkinContactFieldTask] = [singleTask];
        const singleInput: {
          readonly positions: Float64Array<SharedArrayBuffer>;
          readonly normals: Float64Array<SharedArrayBuffer>;
          readonly tasks: readonly IHumanSkinContactFieldTask[];
        } = {
          positions: message.positions,
          normals: message.normals,
          tasks: singleTasks,
        };
        for (;;) {
          if (Atomics.load(control, CTRL_FAILED) !== 0) break;
          const slot: number = Atomics.add(control, CTRL_NEXT_TASK, 1);
          if (slot >= total) break;
          const item: IQueuedFieldTask = message.tasks[slot]!;
          singleTask.region = item.region;
          singleTask.vertices = message.vertices.subarray(
            item.vertexStart,
            item.vertexEnd,
          );
          singleTask.segment = item.segment;
          singleTask.joined = item.joined;
          singleTask.samples = item.samples;
          const field: IAutoMovieImplicitRegion | null =
            dispatch.fitRegions(singleInput)[0]!;
          items.push({ index: item.index, field });
        }
        replyPort.postMessage({ ok: true, batchId, items });
      } else if (message.type === "init-bake") {
        dispatch.initBake(message.context);
        replyPort.postMessage({ ok: true, batchId });
      } else if (message.type === "sample-wave") {
        const results: IHumanSkinContactSampleResult[] = dispatch.sampleWave(
          message.requests,
        );
        const transfers: readonly ArrayBuffer[] =
          collectTransferableSampleBuffers(results);
        postSampleReply(
          replyPort,
          message.profile === true
            ? {
                ok: true,
                batchId,
                results,
                transferredBuffers: transfers.length,
              }
            : { ok: true, batchId, results },
          transfers,
        );
      } else if (message.type === "sample-wave-queue") {
        const items: IQueuedSampleReplyItem[] = [];
        const total: number = message.requests.length;
        const singleRequests: [IHumanSkinContactSampleRequest] = [
          EMPTY_SAMPLE_REQUEST,
        ];
        for (;;) {
          if (Atomics.load(control, CTRL_FAILED) !== 0) break;
          const slot: number = Atomics.add(control, CTRL_NEXT_TASK, 1);
          if (slot >= total) break;
          const item: IQueuedSampleRequest = message.requests[slot]!;
          singleRequests[0] = item.request;
          const result: IHumanSkinContactSampleResult =
            dispatch.sampleWave(singleRequests)[0]!;
          items.push({ index: item.index, result });
        }
        const transfers: readonly ArrayBuffer[] =
          collectTransferableQueuedSampleBuffers(items);
        postSampleReply(
          replyPort,
          message.profile === true
            ? {
                ok: true,
                batchId,
                items,
                transferredBuffers: transfers.length,
              }
            : { ok: true, batchId, items },
          transfers,
        );
      } else if (message.type === "clear-bake") {
        dispatch.clearBake();
        replyPort.postMessage({ ok: true, batchId });
      }
      inFlightBatchId = null;
      Atomics.sub(control, CTRL_PENDING, 1);
      Atomics.notify(control, CTRL_PENDING);
    } catch (error: unknown) {
      inFlightBatchId = null;
      replyPort.postMessage({
        ok: false,
        batchId,
        error: formatWorkerError(error),
      });
      Atomics.store(control, CTRL_FAILED, 1);
      Atomics.sub(control, CTRL_PENDING, 1);
      Atomics.notify(control, CTRL_PENDING);
    }
  });

  // The monitor publishes aggregate readiness on `CTRL_READY` once every
  // compute worker has posted `"ready"`, synchronizing `started` and `CTRL_READY`.
  parentPort.postMessage({ type: "ready" });
}

const CTRL_PENDING: number = 0;
const CTRL_FAILED: number = 1;
const CTRL_FATAL: number = 3;
const CTRL_CLOSING: number = 4;
const CTRL_NEXT_TASK: number = 5;
const EMPTY_I32: Int32Array = new Int32Array(0);
const EMPTY_TRANSFERS: readonly ArrayBuffer[] = [];
const EMPTY_SAMPLE_REQUEST: IHumanSkinContactSampleRequest = {
  jobIndex: 0,
  angle: 0,
};

function formatWorkerError(error: unknown): string {
  return error instanceof Error ? (error.stack ?? error.message) : String(error);
}

/**
 * Return the underlying `ArrayBuffer` when `view` exclusively owns a non-empty,
 * full-buffer, fixed-length, non-detached `ArrayBuffer`; otherwise `null`.
 */
function extractTransferableBuffer(
  view: Int32Array | Float64Array,
): ArrayBuffer | null {
  if (view.byteLength === 0) return null;
  const buffer: ArrayBufferLike = view.buffer;
  if (!(buffer instanceof ArrayBuffer)) return null;
  if (view.byteOffset !== 0 || view.byteLength !== buffer.byteLength)
    return null;
  const descriptor: ArrayBuffer & {
    readonly detached?: boolean;
    readonly resizable?: boolean;
  } = buffer;
  if (descriptor.detached === true || descriptor.resizable === true)
    return null;
  return buffer;
}

/**
 * Collect exclusively owned, non-empty, unaliased, fixed-length `ArrayBuffer`s
 * from one wave's sample results for zero-copy `MessagePort` transfer.
 *
 * Avoids `Map` and closure allocations on empty, rest-angle, and 1-result waves
 * while matching exact multiplicity-1 exclusion across all aliasing patterns.
 */
export function collectTransferableSampleBuffers(
  results: readonly IHumanSkinContactSampleResult[],
): readonly ArrayBuffer[] {
  return collectUniqueTransferableBuffers(
    results.length,
    (index: number): IHumanSkinContactSampleResult => results[index]!,
  );
}

/** Collect transferable buffers directly from queued reply items without a duplicate array. */
function collectTransferableQueuedSampleBuffers(
  items: readonly IQueuedSampleReplyItem[],
): readonly ArrayBuffer[] {
  return collectUniqueTransferableBuffers(
    items.length,
    (index: number): IHumanSkinContactSampleResult => items[index]!.result,
  );
}

/** Track buffer multiplicity with zero-Map fast paths for 0..2 distinct buffers. */
function collectUniqueTransferableBuffers(
  count: number,
  readResult: (index: number) => IHumanSkinContactSampleResult,
): readonly ArrayBuffer[] {
  if (count === 0) return EMPTY_TRANSFERS;
  let first: ArrayBuffer | null = null;
  let firstCount: number = 0;
  let second: ArrayBuffer | null = null;
  let secondCount: number = 0;
  let counts: Map<ArrayBuffer, number> | null = null;

  for (let i: number = 0; i < count; ++i) {
    const result: IHumanSkinContactSampleResult = readResult(i);
    for (let slot: number = 0; slot < 2; ++slot) {
      const buffer: ArrayBuffer | null = extractTransferableBuffer(
        slot === 0 ? result.vertices : result.shifts,
      );
      if (buffer === null) continue;
      if (counts !== null) {
        counts.set(buffer, (counts.get(buffer) ?? 0) + 1);
        continue;
      }
      if (first === null) {
        first = buffer;
        firstCount = 1;
        continue;
      }
      if (buffer === first) {
        firstCount += 1;
        continue;
      }
      if (second === null) {
        second = buffer;
        secondCount = 1;
        continue;
      }
      if (buffer === second) {
        secondCount += 1;
        continue;
      }
      counts = new Map<ArrayBuffer, number>();
      counts.set(first, firstCount);
      counts.set(second, secondCount);
      counts.set(buffer, 1);
    }
  }

  if (counts !== null) {
    const transfers: ArrayBuffer[] = [];
    for (const [buffer, seen] of counts)
      if (seen === 1) transfers.push(buffer);
    return transfers;
  }
  if (first === null) return EMPTY_TRANSFERS;
  if (second === null) return firstCount === 1 ? [first] : EMPTY_TRANSFERS;
  if (firstCount === 1 && secondCount === 1) return [first, second];
  if (firstCount === 1) return [first];
  if (secondCount === 1) return [second];
  return EMPTY_TRANSFERS;
}

/** Post one sample reply, passing a transfer list only when transferable buffers exist. */
function postSampleReply(
  replyPort: MessagePort,
  payload: unknown,
  transfers: readonly ArrayBuffer[],
): void {
  if (transfers.length === 0) replyPort.postMessage(payload);
  else replyPort.postMessage(payload, transfers);
}

interface IQueuedSampleReplyItem {
  readonly index: number;
  readonly result: IHumanSkinContactSampleResult;
}

interface IWorkerBootData {
  readonly kind: "automovie-human-contact-worker";
  readonly workerId: number;
  readonly control: SharedArrayBuffer;
  readonly requestPort?: MessagePort;
  readonly replyPort: MessagePort;
}

interface IQueuedFieldTask {
  readonly index: number;
  readonly region: number;
  readonly vertexStart: number;
  readonly vertexEnd: number;
  readonly segment: readonly number[] | null;
  readonly joined: readonly [boolean, boolean];
  readonly samples: number;
}

interface IQueuedSampleRequest {
  readonly index: number;
  readonly request: IHumanSkinContactSampleRequest;
}

type IWorkerRequest =
  | {
      readonly type: "fit-regions";
      readonly batchId: number;
      readonly positions: Float64Array<SharedArrayBuffer>;
      readonly normals: Float64Array<SharedArrayBuffer>;
      readonly tasks: readonly IHumanSkinContactFieldTask[];
    }
  | {
      readonly type: "fit-regions-queue";
      readonly batchId: number;
      readonly positions: Float64Array<SharedArrayBuffer>;
      readonly normals: Float64Array<SharedArrayBuffer>;
      readonly vertices: Int32Array<SharedArrayBuffer>;
      readonly tasks: readonly IQueuedFieldTask[];
    }
  | {
      readonly type: "init-bake";
      readonly batchId: number;
      readonly context: IHumanSkinContactBakeContext;
    }
  | {
      readonly type: "sample-wave";
      readonly batchId: number;
      readonly requests: readonly IHumanSkinContactSampleRequest[];
      readonly profile?: boolean;
    }
  | {
      readonly type: "sample-wave-queue";
      readonly batchId: number;
      readonly requests: readonly IQueuedSampleRequest[];
      readonly profile?: boolean;
    }
  | {
      readonly type: "clear-bake";
      readonly batchId: number;
    }
  | {
      readonly type: "shutdown";
    };
