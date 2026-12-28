import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { describe, test, vi } from "vitest";
import type {
  PoolOptions,
  PoolWorker,
  WorkerRequest,
  WorkerResponse,
} from "vitest/node";

import type { IUnitStep } from "./IUnitStep";
import { createLimitedWorker } from "./createLimitedWorker.ts";

/** The limit of every file, in milliseconds. */
const LIMIT: number = 40;

/** A limit that no test here reaches, in milliseconds. */
const FAR: number = 60_000;

const HANGS: string = "/package/src/hangs.test.ts";
const FIRST: string = "/package/src/first.test.ts";
const LAST: string = "/package/src/last.test.ts";

/** A worker's own process, which never answers for the file that hangs. */
interface IProcess {
  worker: PoolWorker;
  sent: WorkerRequest[];
  stopped: boolean;
}

/** The step in which the hanging file stays open. */
interface IOpenStep {
  id?: string;
  nextId?: string;
  limitMs?: number;

  /** Whether the file ends as soon as the step has been stopped once. */
  passes: boolean;
}

interface IScene {
  worker: PoolWorker;
  processes: IProcess[];
  stops: string[];

  /** Every stop with the step that was open and whether the file is played again. */
  open: [string | undefined, boolean][];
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

function createProcess(
  failing: string | undefined,
  onHang: () => boolean,
): IProcess {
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
          if (file!.filepath !== HANGS || onHang())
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
  hold?: IOpenStep,
): Promise<IScene> {
  const processes: IProcess[] = [];
  const stops: string[] = [];
  const open: IScene["open"] = [];
  let step: IUnitStep | undefined;
  /** Open the step again, and tell whether the file ends without it. */
  const onHang = (): boolean => {
    if (hold === undefined) return false;
    const next = hold.nextId !== undefined && stops.length > 0;
    step = {
      file: HANGS,
      id: next ? hold.nextId : hold.id,
      name: next ? "another case" : "a case",
      at: Date.now(),
      ...(hold.limitMs === undefined ? {} : { limitMs: hold.limitMs }),
    };
    return hold.passes && stops.length >= (hold.nextId === undefined ? 1 : 2);
  };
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
    limitMs: hold === undefined ? LIMIT : FAR,
    stepLimitMs: hold === undefined ? FAR : LIMIT,
    create(): PoolWorker {
      processes.push(createProcess(failing, onHang));
      return processes.at(-1)!.worker;
    },
    readStep: (file: string): IUnitStep | undefined => file === HANGS ? step : undefined,
    onStop(file: string, own: IUnitStep | undefined, replayed: boolean): void {
      stops.push(file);
      open.push([own?.name, replayed]);
    },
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
    open,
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

  test("plays a file again without the step that never ends, and leaves its failure to that try", async (): Promise<void> => {
    const { processes, open, end }: IScene = await play([FIRST, HANGS, LAST], undefined, { id: "1", passes: true });
    assert.deepEqual(messages(await end), []);
    assert.deepEqual(open, [["a case", true]]);
    assert.deepEqual(processes.map(played), [[FIRST, HANGS], [HANGS, LAST]]);
  });

  test("two different stopped steps each restart the file once and leave the next file intact", async (): Promise<void> => {
    const scene = await play([FIRST, HANGS, LAST], undefined, { id: "A", nextId: "B", passes: true });
    try {
      assert.deepEqual(messages(await scene.end), []);
      assert.deepEqual(scene.stops, [HANGS, HANGS]);
      assert.deepEqual(scene.open, [["a case", true], ["another case", true]]);
      assert.deepEqual(scene.processes.map(played), [[FIRST, HANGS], [HANGS], [HANGS, LAST]]);
      assert.deepEqual(scene.processes.map((own) => own.stopped), [true, true, false]);
    } finally {
      await scene.worker.stop();
    }
  });

  test("fails the run for a file that hangs while loading or twice in one step", async (): Promise<void> => {
    const reason: string = `${HANGS} was stopped after its limit of ${LIMIT} ms in "a case" and counts as failed.`;
    const loading: IScene = await play([HANGS, LAST], undefined, { passes: false });
    assert.deepEqual(messages(await loading.end), [reason]);
    assert.deepEqual(loading.open, [["a case", false]]);
    assert.deepEqual(loading.processes.map(played), [[HANGS], [LAST]]);
    const twice: IScene = await play([HANGS, LAST], undefined, { id: "1", passes: false });
    assert.deepEqual(messages(await twice.end), [reason]);
    assert.deepEqual(twice.open, [["a case", true], ["a case", false]]);
    assert.deepEqual(twice.processes.map(played), [[HANGS], [HANGS], [LAST]]);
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

  test.each([false, true])("plays no further file of a cancelled run with a named step %s", async (
    named,
  ): Promise<void> => {
    vi.useFakeTimers();
    try {
      const { worker, processes, end, cancel, stops, open }: IScene = await play(
        [HANGS, LAST], undefined, named ? { id: "case", passes: true } : undefined,
      );
      let finished: number = 0;
      worker.on("message", (response: WorkerResponse): void => {
        if (response.type === "testfileFinished") ++finished;
      });
      await vi.advanceTimersByTimeAsync(0);
      assert.deepEqual(processes.map(played), [[HANGS]]);
      cancel();
      await vi.runAllTimersAsync();
      assert.deepEqual(processes.map(played), [[HANGS], []]);
      assert.deepEqual(stops, [HANGS]);
      assert.deepEqual(open, [[named ? "a case" : undefined, false]]);
      assert.equal(finished, 1);
      assert.equal(messages(await end).length, 1);
      await worker.stop();
    } finally {
      vi.useRealTimers();
    }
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

  test("honors a step's declared limitMs when it exceeds stepLimitMs and ignores non-finite or smaller limits", async (): Promise<void> => {
    vi.useFakeTimers();
    try {
      const longer: IScene = await play([HANGS], undefined, {
        limitMs: 3 * LIMIT,
        passes: false,
      });
      await vi.advanceTimersByTimeAsync(2 * LIMIT);
      assert.deepEqual(longer.stops, []);
      await vi.advanceTimersByTimeAsync(LIMIT + 1);
      assert.deepEqual(longer.stops, [HANGS]);
      assert.deepEqual(messages(await longer.end), [
        `${HANGS} was stopped after its limit of ${3 * LIMIT} ms in "a case" and counts as failed.`,
      ]);
      await longer.worker.stop();

      for (const ignored of [Infinity, Number.NaN, 0, LIMIT / 2]) {
        const scene: IScene = await play([HANGS], undefined, {
          limitMs: ignored,
          passes: false,
        });
        await vi.advanceTimersByTimeAsync(LIMIT + 1);
        assert.deepEqual(scene.stops, [HANGS], String(ignored));
        assert.deepEqual(messages(await scene.end), [
          `${HANGS} was stopped after its limit of ${LIMIT} ms in "a case" and counts as failed.`,
        ]);
        await scene.worker.stop();
      }
    } finally {
      vi.useRealTimers();
    }
  });
});
