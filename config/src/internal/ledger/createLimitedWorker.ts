import { EventEmitter } from "node:events";
import type { PoolWorker, WorkerRequest, WorkerResponse } from "vitest/node";

import type { ILimitedWorkerProps } from "./ILimitedWorkerProps";

/**
 * Give each test file of a run its own time limit.
 *
 * Vitest hands all files of a package to one worker in one request, and its
 * test limits are timers of that worker. A loop that never gives back control
 * lets no timer fire, so it would hide every file behind it. This worker hands
 * on one file at a time and measures it from outside. When a file reaches the
 * limit, its process is replaced by a new one, which plays the files that are
 * left. The run ends with an error for each stopped file, so it never passes.
 */
export function createLimitedWorker(
  { options, limitMs, create, onStop }: ILimitedWorkerProps,
): PoolWorker {
  const events: EventEmitter = new EventEmitter();
  let worker: PoolWorker = create(options);
  let start: WorkerRequest | undefined;
  let run: IRun | undefined;
  let left: ITestFile[] = [];
  let errors: unknown[] = [];
  let timer: NodeJS.Timeout | undefined;
  let replacement: Promise<void> | undefined;
  // A cancelled run ends with the file in hand.
  const offCancel: () => void = options.project.vitest.onCancel((): void => {
    left = [];
  });

  function playNext(): void {
    if (run === undefined) return;
    const file: ITestFile | undefined = left.shift();
    if (file === undefined) {
      run = undefined;
      const end: WorkerResponse = {
        __vitest_worker_response__: true,
        type: "testfileFinished",
        ...(errors.length === 0 ? {} : { error: new AggregateError(errors) }),
      };
      events.emit("message", end);
      return;
    }
    timer = setTimeout((): void => {
      replacement = replace(file);
    }, limitMs);
    worker.send({ ...run, context: { ...run.context, files: [file] } });
  }

  /** Stop the process of a file that reached the limit and start another. */
  async function replace(file: ITestFile): Promise<void> {
    detach();
    errors.push(
      new Error(
        `${file.filepath} was stopped after its limit of ${limitMs} ms and counts as failed.`,
      ),
    );
    try {
      onStop(file.filepath);
      await worker.stop();
      worker = create(options);
      await worker.start();
      attach();
      worker.send(start!);
    } catch (error) {
      onError(error);
    } finally {
      replacement = undefined;
    }
  }

  function onMessage(data: unknown): void {
    const message: Partial<WorkerResponse> | undefined = worker.deserialize(
      data,
    ) as Partial<WorkerResponse> | undefined;
    const type: WorkerResponse["type"] | undefined = message?.__vitest_worker_response__ &&
      message.type;
    if (
      run === undefined ||
      (type !== "testfileFinished" &&
      type !== "started")
    ) {
      events.emit("message", data);
      return;
    }
    if (type === "started") {
      // Vitest has seen the first process start and knows of no other.
      if (message!.error !== undefined) onError(message!.error);
      else playNext();
      return;
    }
    clearTimeout(timer);
    if (message!.error !== undefined) errors.push(message!.error);
    playNext();
  }

  function onExit(...reason: unknown[]): void {
    clearTimeout(timer);
    run = undefined;
    events.emit("exit", ...reason);
  }

  function onError(error: unknown): void {
    // Vitest no longer listens once it is stopping the worker itself.
    if (events.listenerCount("error") !== 0) events.emit("error", error);
  }

  function attach(): void {
    worker.on("message", onMessage);
    worker.on("exit", onExit);
    worker.on("error", onError);
  }

  function detach(): void {
    worker.off("message", onMessage);
    worker.off("exit", onExit);
    worker.off("error", onError);
    // An error of the process that is being stopped says nothing.
    worker.on("error", (): void => {});
  }

  return {
    name: "limited-forks",
    cacheFs: worker.cacheFs,
    on: (event: string, callback: Listener): void => void events.on(event, callback),
    off: (event: string, callback: Listener): void => void events.off(event, callback),
    deserialize: (data: unknown): unknown => worker.deserialize(data),
    async start(): Promise<void> {
      await worker.start();
      attach();
    },
    send(message: WorkerRequest): void {
      if (message.type === "run") {
        run = message;
        left = [...message.context.files];
        errors = [];
        playNext();
        return;
      }
      if (message.type === "start") start = message;
      // An answer to a stopped process has no reader.
      if (replacement === undefined) worker.send(message);
    },
    async stop(): Promise<void> {
      offCancel();
      clearTimeout(timer);
      run = undefined;
      await replacement;
      detach();
      await worker.stop();
    },
  };
}
type IRun = Extract<WorkerRequest, { type: "run" }>;
type ITestFile = IRun["context"]["files"][number];

type Listener = Parameters<PoolWorker["on"]>[1];
