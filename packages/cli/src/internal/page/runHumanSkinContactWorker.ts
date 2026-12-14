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
  const replyPort: MessagePort = data.replyPort;
  const dispatch: IHumanSkinContactWorkerDispatch = createDispatch();

  parentPort.on("message", (message: IWorkerRequest): void => {
    if (message.type === "shutdown") {
      dispatch.clearBake();
      replyPort.close();
      parentPort!.close();
      return;
    }
    const batchId: number = message.batchId;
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
      } else if (message.type === "init-bake") {
        dispatch.initBake(message.context);
        replyPort.postMessage({ ok: true, batchId });
      } else if (message.type === "sample-wave") {
        const results: IHumanSkinContactSampleResult[] = dispatch.sampleWave(
          message.requests,
        );
        const transfers: Set<ArrayBuffer> = new Set();
        for (const result of results) {
          if (result.vertices.buffer instanceof ArrayBuffer)
            transfers.add(result.vertices.buffer);
          if (result.shifts.buffer instanceof ArrayBuffer)
            transfers.add(result.shifts.buffer);
        }
        replyPort.postMessage(
          { ok: true, batchId, results },
          Array.from(transfers),
        );
      } else if (message.type === "clear-bake") {
        dispatch.clearBake();
        replyPort.postMessage({ ok: true, batchId });
      }
      Atomics.sub(control, CTRL_PENDING, 1);
      Atomics.notify(control, CTRL_PENDING);
    } catch (error: unknown) {
      replyPort.postMessage({
        ok: false,
        batchId,
        error:
          error instanceof Error
            ? (error.stack ?? error.message)
            : String(error),
      });
      Atomics.store(control, CTRL_FAILED, 1);
      Atomics.sub(control, CTRL_PENDING, 1);
      Atomics.notify(control, CTRL_PENDING);
    }
  });

  Atomics.add(control, CTRL_READY, 1);
  Atomics.notify(control, CTRL_READY);
  parentPort.postMessage({ type: "ready" });
}

const CTRL_PENDING: number = 0;
const CTRL_FAILED: number = 1;
const CTRL_READY: number = 2;

interface IWorkerBootData {
  readonly kind: "automovie-human-contact-worker";
  readonly workerId: number;
  readonly control: SharedArrayBuffer;
  readonly replyPort: MessagePort;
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
      readonly type: "clear-bake";
      readonly batchId: number;
    }
  | {
      readonly type: "shutdown";
    };
