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
 * `Atomics.wait`, drains replies synchronously via `receiveMessageOnPort`, and
 * writes each slice to its exact input indices `[start, end)` so synchronous
 * fallback, 1 worker and N workers produce bit-identical results.
 */
export async function createHumanSkinContactWorkerPool(
  options: IHumanSkinContactWorkerPoolOptions,
): Promise<IHumanSkinContactWorkerPool> {
  const workerCount: number = Math.max(0, Math.floor(options.workerCount));
  if (workerCount === 0) {
    const dispatch: IHumanSkinContactWorkerDispatch =
      options.createFallbackDispatch();
    const executor: IHumanSkinContactExecutor = {
      fitRegions(
        input: IHumanSkinContactFitInput,
      ): (IAutoMovieImplicitRegion | null)[] {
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
        dispatch.initBake(context);
        try {
          return run(
            (
              requests: readonly IHumanSkinContactSampleRequest[],
            ): IHumanSkinContactSampleResult[] => dispatch.sampleWave(requests),
          );
        } finally {
          dispatch.clearBake();
        }
      },
    };
    return {
      workerCount: 0,
      runContact<T>(run: (exec: IHumanSkinContactExecutor) => T): T {
        return run(executor);
      },
      close: async (): Promise<void> => undefined,
    };
  }

  const timeoutMs: number = options.timeoutMs ?? DEFAULT_BATCH_TIMEOUT_MS;
  const control: Int32Array<SharedArrayBuffer> = new Int32Array(
    new SharedArrayBuffer(16),
  );
  const workers: Worker[] = [];
  const ports: MessagePort[] = [];

  try {
    const readyPromises: Promise<boolean>[] = [];
    for (let w: number = 0; w < workerCount; ++w) {
      const channel: MessageChannel = new MessageChannel();
      const worker: Worker = new Worker(options.workerScript, {
        eval: options.eval === true,
        execArgv: [],
        workerData: {
          kind: "automovie-human-contact-worker",
          workerId: w,
          control: control.buffer,
          replyPort: channel.port2,
        },
        transferList: [channel.port2],
      });
      workers.push(worker);
      ports.push(channel.port1);
      readyPromises.push(awaitWorkerReady(worker, w, timeoutMs));
    }
    await Promise.all(readyPromises);
  } catch (error: unknown) {
    await terminateAll(workers, ports);
    throw error;
  }

  let closed: boolean = false;

  function waitBatch(activeCount: number): void {
    const deadline: number = Date.now() + timeoutMs;
    for (;;) {
      const remaining: number = Atomics.load(control, CTRL_PENDING);
      if (remaining <= 0) break;
      const budget: number = deadline - Date.now();
      if (budget <= 0)
        throw new Error(
          `Contact worker pool timed out after ${timeoutMs} ms waiting for ${remaining}/${activeCount} workers.`,
        );
      const status: "ok" | "not-equal" | "timed-out" = Atomics.wait(
        control,
        CTRL_PENDING,
        remaining,
        Math.min(budget, WAIT_SLICE_MS),
      );
      if (status === "timed-out" && Date.now() >= deadline)
        throw new Error(
          `Contact worker pool timed out after ${timeoutMs} ms waiting for ${Atomics.load(control, CTRL_PENDING)}/${activeCount} workers.`,
        );
    }
  }

  function drainReplies<R extends IWorkerReply>(count: number): R[] {
    const replies: R[] = new Array<R>(count);
    let firstError: Error | undefined;
    for (let w: number = 0; w < count; ++w) {
      const message: { message: unknown } | undefined = receiveMessageOnPort(
        ports[w]!,
      );
      if (message === undefined) {
        firstError ??= new Error(
          `Contact worker ${w} completed without posting a reply.`,
        );
        continue;
      }
      const reply: R = message.message as R;
      if (!reply.ok) {
        firstError ??= new Error(
          `Contact worker ${w} failed: ${reply.error ?? "unknown error"}`,
        );
        continue;
      }
      replies[w] = reply;
    }
    if (firstError !== undefined) throw firstError;
    return replies;
  }

  function broadcastAll(message: unknown): void {
    Atomics.store(control, CTRL_FAILED, 0);
    Atomics.store(control, CTRL_PENDING, workerCount);
    for (let w: number = 0; w < workerCount; ++w) workers[w]!.postMessage(message);
    waitBatch(workerCount);
    drainReplies<IWorkerReply>(workerCount);
  }

  const executor: IHumanSkinContactExecutor = {
    fitRegions(
      input: IHumanSkinContactFitInput,
    ): (IAutoMovieImplicitRegion | null)[] {
      if (closed) throw new Error("Contact worker pool is already closed.");
      const count: number = input.tasks.length;
      if (count === 0) return [];
      const sharedPositions: Float64Array<SharedArrayBuffer> =
        packSharedBufferView(input.positions, "f64");
      const sharedNormals: Float64Array<SharedArrayBuffer> =
        packSharedBufferView(input.normals, "f64");
      const ranges: AutoMovieCoreImplicitSkinning.IWorkRange[] =
        AutoMovieCoreImplicitSkinning.partitionRange(count, workerCount);
      Atomics.store(control, CTRL_FAILED, 0);
      Atomics.store(control, CTRL_PENDING, ranges.length);
      for (let w: number = 0; w < ranges.length; ++w) {
        const range: AutoMovieCoreImplicitSkinning.IWorkRange = ranges[w]!;
        workers[w]!.postMessage({
          type: "fit-regions",
          positions: sharedPositions,
          normals: sharedNormals,
          tasks: input.tasks.slice(range.start, range.end),
        });
      }
      waitBatch(ranges.length);
      const replies: IFitReply[] = drainReplies<IFitReply>(ranges.length);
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
      if (closed) throw new Error("Contact worker pool is already closed.");
      const sharedContext: IHumanSkinContactBakeContext =
        packSharedBakeContext(context);
      broadcastAll({ type: "init-bake", context: sharedContext });
      let failed: boolean = false;
      try {
        return run(
          (
            requests: readonly IHumanSkinContactSampleRequest[],
          ): IHumanSkinContactSampleResult[] => {
            const count: number = requests.length;
            if (count === 0) return [];
            const ranges: AutoMovieCoreImplicitSkinning.IWorkRange[] =
              AutoMovieCoreImplicitSkinning.partitionRange(count, workerCount);
            Atomics.store(control, CTRL_FAILED, 0);
            Atomics.store(control, CTRL_PENDING, ranges.length);
            for (let w: number = 0; w < ranges.length; ++w) {
              const range: AutoMovieCoreImplicitSkinning.IWorkRange =
                ranges[w]!;
              workers[w]!.postMessage({
                type: "sample-wave",
                requests: requests.slice(range.start, range.end),
              });
            }
            waitBatch(ranges.length);
            const replies: ISampleReply[] = drainReplies<ISampleReply>(
              ranges.length,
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
        throw error;
      } finally {
        if (!failed && !closed) broadcastAll({ type: "clear-bake" });
      }
    },
  };

  return {
    workerCount,
    runContact<T>(run: (exec: IHumanSkinContactExecutor) => T): T {
      return run(executor);
    },
    async close(): Promise<void> {
      if (closed) return;
      closed = true;
      await terminateAll(workers, ports);
    },
  };
}

const CTRL_PENDING: number = 0;
const CTRL_FAILED: number = 1;
const DEFAULT_BATCH_TIMEOUT_MS: number = 15 * 60_000;
const WAIT_SLICE_MS: number = 1_000;

interface IWorkerReply {
  readonly ok: boolean;
  readonly error?: string;
}

interface IFitReply extends IWorkerReply {
  readonly fields: readonly (IAutoMovieImplicitRegion | null)[];
}

interface ISampleReply extends IWorkerReply {
  readonly results: readonly IHumanSkinContactSampleResult[];
}

/** Pack immutable bulk mesh buffers into read-only SharedArrayBuffer views once. */
function packSharedBakeContext(
  context: IHumanSkinContactBakeContext,
): IHumanSkinContactBakeContext {
  const sharedPositions: Float64Array<SharedArrayBuffer> = packSharedBufferView(
    context.positions,
    "f64",
  );
  const sharedNormals: Float64Array<SharedArrayBuffer> | null =
    context.normals === null
      ? null
      : packSharedBufferView(context.normals, "f64");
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

/** Await one worker's initial `"ready"` message on its built-in parentPort. */
function awaitWorkerReady(
  worker: Worker,
  workerId: number,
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
            `Contact worker ${workerId} did not become ready within ${timeoutMs} ms.`,
          ),
        );
      }, timeoutMs);
      const onMessage = (message: unknown): void => {
        if (
          typeof message === "object" &&
          message !== null &&
          (message as { type?: unknown }).type === "ready"
        ) {
          cleanup();
          resolve(true);
        }
      };
      const onError = (error: unknown): void => {
        cleanup();
        reject(
          error instanceof Error
            ? error
            : new Error(`Contact worker ${workerId} error: ${String(error)}`),
        );
      };
      const onExit = (code: number): void => {
        cleanup();
        reject(
          new Error(
            `Contact worker ${workerId} exited before ready (code ${code}).`,
          ),
        );
      };
      const cleanup = (): void => {
        clearTimeout(timer);
        worker.off("message", onMessage);
        worker.off("error", onError);
        worker.off("exit", onExit);
      };
      worker.on("message", onMessage);
      worker.once("error", onError);
      worker.once("exit", onExit);
    },
  );
}

/** Close all ports and terminate all worker threads cleanly. */
async function terminateAll(
  workers: readonly Worker[],
  ports: readonly MessagePort[],
): Promise<void> {
  for (const port of ports) port.close();
  await Promise.all(
    workers.map(
      async (worker: Worker): Promise<void> => {
        try {
          worker.postMessage({ type: "shutdown" });
        } catch {
          // Worker may already be exiting.
        }
        await worker.terminate();
      },
    ),
  );
}
