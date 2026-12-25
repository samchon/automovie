import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { describe, test } from "vitest";
import type {
  PoolOptions,
  PoolWorker,
  WorkerRequest,
  WorkerResponse,
} from "vitest/node";

import { createLimitedWorker } from "./createLimitedWorker";

/** The limit of every file, in milliseconds. */
const LIMIT: number = 40;

const HANGS: string = "/package/src/hangs.test.ts";
const FIRST: string = "/package/src/first.test.ts";
const LAST: string = "/package/src/last.test.ts";

/** A worker's own process, which never answers for the file that hangs. */
interface IProcess {
  worker: PoolWorker;
  sent: WorkerRequest[];
  stopped: boolean;
}

interface IScene {
  worker: PoolWorker;
  processes: IProcess[];
  stops: string[];
  cancel(): void;
  /** Resolves with the answer to the whole run. */
  end: Promise<WorkerResponse>;
}

function respond(
  events: EventEmitter,
  type: WorkerResponse["type"],
  error?: unknown,
): void {
  setImmediate((): boolean =>
    events.emit("message", {
      __vitest_worker_response__: true,
      type,
      ...(error === undefined ? {} : { error }),
    }),
  );
}

function createProcess(failing: string | undefined): IProcess {
  const events: EventEmitter = new EventEmitter();
  const sent: WorkerRequest[] = [];
  const own: IProcess = {
    sent,
    stopped: false,
    worker: {
      name: "forks",
      cacheFs: true,
      on: (event: string, callback: (...args: unknown[]) => void): void => void events.on(event, callback),
      off: (event: string, callback: (...args: unknown[]) => void): void => void events.off(event, callback),
      deserialize: (data: unknown): unknown => data,
      start: async (): Promise<void> => {},
      stop: async (): Promise<void> => {
        own.stopped = true;
        events.emit("exit", null, "SIGTERM");
      },
      send(message: WorkerRequest): void {
        assert.equal(own.stopped, false);
        sent.push(message);
        if (message.type === "start") respond(events, "started");
        else if (message.type === "stop") respond(events, "stopped");
        else if (message.type === "run") {
          const [file] = message.context.files;
          if (file!.filepath !== HANGS)
            respond(events, "testfileFinished", file!.filepath === failing ? new Error("broken") : undefined);
        }
      },
    },
  };
  return own;
}

/** Start a limited worker and hand it the files as Vitest does, in one request. */
async function play(
  files: readonly string[],
  failing?: string,
): Promise<IScene> {
  const processes: IProcess[] = [];
  const stops: string[] = [];
  const cancels: Set<() => void> = new Set();
  const worker: PoolWorker = createLimitedWorker({
    options: {
      project: {
        vitest: {
          onCancel(listener: () => void): () => void {
            cancels.add(listener);
            return (): void => void cancels.delete(listener);
          },
        },
      },
    } as unknown as PoolOptions,
    limitMs: LIMIT,
    create(): PoolWorker {
      processes.push(createProcess(failing));
      return processes.at(-1)!.worker;
    },
    onStop: (file: string): void => void stops.push(file),
  });
  await worker.start();
  worker.on("exit", (): void => assert.fail("Vitest was told of an exit"));
  worker.on("error", (error: unknown): void => assert.fail(String(error)));
  const end: Promise<WorkerResponse> = new Promise((
    resolve: (response: WorkerResponse) => void,
  ): void => {
    worker.on("message", (response: WorkerResponse): void => {
      if (response.type === "testfileFinished") resolve(response);
      else if (response.type === "started")
        worker.send({
          __vitest_worker_request__: true,
          type: "run",
          context: { files: files.map((filepath: string): object => ({ filepath })) },
        } as unknown as WorkerRequest);
    });
  });
  worker.send(
    { __vitest_worker_request__: true, type: "start" } as unknown as WorkerRequest,
  );
  return {
    worker,
    processes,
    stops,
    end,
    cancel: (): void =>
      cancels.forEach((listener: () => void): void => listener()),
  };
}

function played({ sent }: IProcess): string[] {
  return sent.flatMap((message: WorkerRequest): string[] =>
    message.type === "run"
      ? message.context.files.map(
          ({ filepath }: { filepath: string }): string => filepath,
        )
      : [],
  );
}

function messages(response: WorkerResponse): string[] {
  return response.error === undefined
    ? []
    : (response.error as AggregateError).errors.map(
        (error: Error): string => error.message,
      );
}

describe("a worker with a limit for each file", () => {
  test("stops the file that never ends, fails the run for it and plays the files behind it", async (): Promise<void> => {
    const { processes, stops, end }: IScene = await play([FIRST, HANGS, LAST]);
    assert.deepEqual(messages(await end), [
      `${HANGS} was stopped after its limit of ${LIMIT} ms and counts as failed.`,
    ]);
    assert.deepEqual(stops, [HANGS]);
    assert.deepEqual(processes.map(played), [[FIRST, HANGS], [LAST]]);
    assert.deepEqual(
      processes.map(({ stopped }: IProcess): boolean => stopped),
      [true, false],
    );
  });

  test("still answers Vitest after the last file was stopped", async (): Promise<void> => {
    const { worker, processes, end }: IScene = await play([HANGS]);
    assert.equal(messages(await end).length, 1);
    const stopped: Promise<void> = new Promise((resolve: () => void): void => {
      worker.on("message", (response: WorkerResponse): void => {
        if (response.type === "stopped") resolve();
      });
    });
    worker.send({ __vitest_worker_request__: true, type: "stop" });
    await stopped;
    await worker.stop();
    assert.deepEqual(
      processes.map((own: IProcess): boolean => own.stopped),
      [true, true],
    );
  });

  test("keeps one process and passes on no error while every file ends", async (): Promise<void> => {
    const { processes, stops, end }: IScene = await play([FIRST, LAST]);
    assert.deepEqual(messages(await end), []);
    assert.deepEqual(stops, []);
    assert.deepEqual(processes.map(played), [[FIRST, LAST]]);
  });

  test("passes on the error of a file and plays the next one", async (): Promise<void> => {
    const { processes, end }: IScene = await play([FIRST, LAST], FIRST);
    assert.deepEqual(messages(await end), ["broken"]);
    assert.deepEqual(processes.map(played), [[FIRST, LAST]]);
  });

  test("plays no further file of a cancelled run", async (): Promise<void> => {
    const { processes, end, cancel }: IScene = await play([HANGS, LAST]);
    await new Promise((resolve: (value: void) => void): void => void setTimeout(resolve, LIMIT / 2));
    cancel();
    await end;
    assert.deepEqual(processes.map(played), [[HANGS], []]);
  });

  test("handles sequential single-file runs with timeout replacement as fileParallelism dispatches them", async (): Promise<void> => {
    const { worker, processes, stops, end }: IScene = await play([FIRST]);
    assert.deepEqual(messages(await end), []);
    const runFile = (filepath: string): Promise<WorkerResponse> =>
      new Promise((resolve: (response: WorkerResponse) => void): void => {
        const listener = (response: WorkerResponse): void => {
          if (response.type !== "testfileFinished") return;
          worker.off("message", listener);
          resolve(response);
        };
        worker.on("message", listener);
        worker.send({
          __vitest_worker_request__: true,
          type: "run",
          context: { files: [{ filepath }] },
        } as unknown as WorkerRequest);
      });
    assert.deepEqual(messages(await runFile(HANGS)), [
      `${HANGS} was stopped after its limit of ${LIMIT} ms and counts as failed.`,
    ]);
    assert.deepEqual(messages(await runFile(LAST)), []);
    assert.deepEqual(stops, [HANGS]);
    assert.deepEqual(processes.map(played), [[FIRST, HANGS], [LAST]]);
    await worker.stop();
  });
});
