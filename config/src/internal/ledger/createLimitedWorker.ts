import { EventEmitter } from "node:events";
import type { PoolWorker, WorkerRequest, WorkerResponse } from "vitest/node";

import type { ILimitedWorkerProps } from "./ILimitedWorkerProps";
import type { IUnitStep } from "./IUnitStep";

/**
 * Give each test file of a run and each of its steps a time limit.
 *
 * Vitest hands all files of a package to one worker in one request, and its
 * test limits are timers of that worker. A loop that never gives back control
 * lets no timer fire, so it would hide every file behind it. This worker hands
 * on one file at a time and measures it from outside. When a file or a step
 * reaches its limit, its process is replaced by a new one, which plays what is
 * left.
 *
 * A file with a stopped test or stopped hooks is played again, where `StepRunner`
 * fails that step by its name and plays the others. A file that was stopped
 * while loading, at its own limit or twice in one step is not played again. The
 * run ends with an error for each such file, so it never passes.
 */
export function createLimitedWorker(
  { options, limitMs, stepLimitMs, create, readStep, onStop }: ILimitedWorkerProps,
): PoolWorker {
  const events: EventEmitter = new EventEmitter();
  let worker: PoolWorker = create(options);
  let start: WorkerRequest | undefined;
  let run: IRun | undefined;
  let left: ITestFile[] = [];
  let fileStart: number | undefined;
  let cancelled: boolean = false;
  let errors: unknown[] = [];
  let timer: NodeJS.Timeout | undefined;
  let replacement: Promise<void> | undefined;
  const stopped = new Map<string, Set<string>>();
  // A cancelled run ends with the file in hand.
  const offCancel: () => void = options.project.vitest.onCancel((): void => {
    cancelled = true;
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
        ...(errors.length === 0 ? {} : { error: new AggregateError(errors, "Test files failed in the worker") }),
      };
      events.emit("message", end);
      return;
    }
    const began = Date.now();
    fileStart ??= began;
    const first = fileStart;
    const remaining = first + limitMs - began;
    if (remaining <= 0) {
      // A replacement can exhaust the file budget before it is ready.
      onStop(file.filepath, undefined, false, {
        kind: "file", attempt: (stopped.get(file.filepath)?.size ?? 0) + 1,
        deadline: first + limitMs, limitMs, elapsedMs: began - first,
      });
      errors.push(new Error(file.filepath + " exceeded its file limit during worker replacement."));
      fileStart = undefined;
      playNext();
      return;
    }
    watch(file, first, began, Math.min(remaining, stepLimitMs));
    worker.send({ ...run, context: { ...run.context, files: [file] } });
  }

  /** Effective timeout for the currently open step, respecting longer declared limits. */
  function effectiveStepLimit(step: IUnitStep | undefined): number {
    const declared: number | undefined = step?.limitMs;
    return declared !== undefined &&
      Number.isFinite(declared) &&
      declared > stepLimitMs
      ? declared
      : stepLimitMs;
  }

  /** Look after some milliseconds whether the file or its open step is over its limit. */
  function watch(file: ITestFile, first: number, began: number, ms: number): void {
    timer = setTimeout((): void => {
      const last: IUnitStep | undefined = readStep(file.filepath);
      // An earlier process may have left the steps of its own try.
      const step: IUnitStep | undefined = last !== undefined && last.at >= began &&
        (last.attempt === undefined || last.attempt === (stopped.get(file.filepath)?.size ?? 0) + 1)
        ? last : undefined;
      const now: number = Date.now();
      const fileLeft: number = first + limitMs - now;
      const stepLeft: number = (step?.at ?? began) + effectiveStepLimit(step) - now;
      if (fileLeft > 0 && stepLeft > 0)
        watch(file, first, began, Math.min(fileLeft, stepLeft));
      else {
        const spent = fileLeft <= 0;
        replacement = replace(file, step, spent, spent ? first : step?.at ?? began, now);
      }
    }, ms);
  }

  /** Stop the process of a file that reached a limit and start another. */
  async function replace(
    file: ITestFile,
    step: IUnitStep | undefined,
    spent: boolean,
    started: number,
    now: number,
  ): Promise<void> {
    detach();
    const prior = stopped.get(file.filepath);
    const attempt = (prior?.size ?? 0) + 1;
    const key = step?.id === undefined ? undefined : JSON.stringify([step.id, step.name]);
    const replayed = !cancelled && !spent && key !== undefined && !prior?.has(key);
    const effective = spent ? limitMs : effectiveStepLimit(step);
    if (!replayed) fileStart = undefined;
    if (replayed) {
      if (prior) prior.add(key);
      else stopped.set(file.filepath, new Set([key]));
      left.unshift(file);
    } else
      errors.push(
        new Error(
          `${file.filepath} was stopped after its limit of ${effective} ms${step === undefined ? "" : ` in "${step.name}"`} and counts as failed.`,
        ),
      );
    try {
      onStop(file.filepath, step, replayed, {
        kind: spent ? "file" : "step",
        attempt,
        deadline: started + effective,
        limitMs: effective,
        elapsedMs: now - started,
      });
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
    fileStart = undefined;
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
        stopped.clear();
        fileStart = undefined;
        cancelled = false;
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
