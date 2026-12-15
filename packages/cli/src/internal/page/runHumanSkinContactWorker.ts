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
        for (;;) {
          if (Atomics.load(control, CTRL_FAILED) !== 0) break;
          const slot: number = Atomics.add(control, CTRL_NEXT_TASK, 1);
          if (slot >= total) break;
          const item: IQueuedFieldTask = message.tasks[slot]!;
          const vertices: Int32Array = message.vertices.subarray(
            item.vertexStart,
            item.vertexEnd,
          );
          const field: IAutoMovieImplicitRegion | null = dispatch.fitRegions({
            positions: message.positions,
            normals: message.normals,
            tasks: [
              {
                region: item.region,
                vertices,
                segment: item.segment,
                joined: item.joined,
                samples: item.samples,
              },
            ],
          })[0]!;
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
        const transfers: ArrayBuffer[] =
          collectTransferableSampleBuffers(results);
        postSampleReply(
          replyPort,
          {
            ok: true,
            batchId,
            results,
            transferredBuffers: transfers.length,
          },
          transfers,
        );
      } else if (message.type === "sample-wave-queue") {
        const items: {
          readonly index: number;
          readonly result: IHumanSkinContactSampleResult;
        }[] = [];
        const waveResults: IHumanSkinContactSampleResult[] = [];
        const total: number = message.requests.length;
        for (;;) {
          if (Atomics.load(control, CTRL_FAILED) !== 0) break;
          const slot: number = Atomics.add(control, CTRL_NEXT_TASK, 1);
          if (slot >= total) break;
          const item: IQueuedSampleRequest = message.requests[slot]!;
          const result: IHumanSkinContactSampleResult = dispatch.sampleWave([
            item.request,
          ])[0]!;
          waveResults.push(result);
          items.push({ index: item.index, result });
        }
        const transfers: ArrayBuffer[] =
          collectTransferableSampleBuffers(waveResults);
        postSampleReply(
          replyPort,
          {
            ok: true,
            batchId,
            items,
            transferredBuffers: transfers.length,
          },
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

function formatWorkerError(error: unknown): string {
  return error instanceof Error ? (error.stack ?? error.message) : String(error);
}

/**
 * Collect exclusively owned, non-empty, unaliased, fixed-length `ArrayBuffer`s
 * from one wave's sample results for zero-copy `MessagePort` transfer.
 *
 * Zero-byte views (such as `prepareMeshContact`'s reused `empty` singleton),
 * subarray views into larger scratch or slab buffers, buffers aliased across
 * multiple views in the same wave, `SharedArrayBuffer`s, resizable buffers,
 * and already-detached buffers are omitted so `postMessage` never detaches
 * persistent singletons or throws `DataCloneError` on subsequent waves.
 */
function collectTransferableSampleBuffers(
  results: readonly IHumanSkinContactSampleResult[],
): ArrayBuffer[] {
  const counts: Map<ArrayBuffer, number> = new Map();
  const inspect = (view: Int32Array | Float64Array): void => {
    if (view.byteLength === 0) return;
    const buffer: ArrayBufferLike = view.buffer;
    if (!(buffer instanceof ArrayBuffer)) return;
    if (view.byteOffset !== 0 || view.byteLength !== buffer.byteLength) return;
    const descriptor: ArrayBuffer & {
      readonly detached?: boolean;
      readonly resizable?: boolean;
    } = buffer;
    if (descriptor.detached === true || descriptor.resizable === true) return;
    counts.set(buffer, (counts.get(buffer) ?? 0) + 1);
  };
  for (const result of results) {
    inspect(result.vertices);
    inspect(result.shifts);
  }
  const transfers: ArrayBuffer[] = [];
  for (const [buffer, count] of counts) if (count === 1) transfers.push(buffer);
  return transfers;
}

/** Post one sample reply, passing a transfer list only when transferable buffers exist. */
function postSampleReply(
  replyPort: MessagePort,
  payload: unknown,
  transfers: ArrayBuffer[],
): void {
  if (transfers.length === 0) replyPort.postMessage(payload);
  else replyPort.postMessage(payload, transfers);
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
    }
  | {
      readonly type: "sample-wave-queue";
      readonly batchId: number;
      readonly requests: readonly IQueuedSampleRequest[];
    }
  | {
      readonly type: "clear-bake";
      readonly batchId: number;
    }
  | {
      readonly type: "shutdown";
    };
