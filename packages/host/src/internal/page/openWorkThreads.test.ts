import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { syncBuiltinESMExports } from "node:module";
import workerThreads, { receiveMessageOnPort, type MessagePort } from "node:worker_threads";
import { afterEach, beforeEach, describe, test, vi } from "vitest";

import type { IWorkAnswer } from "./IWorkAnswer";
import type { IWorkMessage } from "./IWorkMessage";
import type { IWorkThreadData } from "./IWorkThreadData";
import type { IWorkThreads } from "./IWorkThreads";
import { WORK_COUNTERS } from "./WORK_COUNTERS";
import { openWorkThreads } from "./openWorkThreads";

/**
 * A thread that the test moves. No thread starts: the caller's own work, the only
 * code that runs while the caller is busy, lets it take items and answer them.
 */
class StandInThread extends EventEmitter {
  /** Every message that it read, the items without their counters. */
  readonly read: unknown[] = [];
  private readonly port: MessagePort;
  private counters: Int32Array = new Int32Array(2);

  constructor(readonly file: string, options: { readonly workerData: IWorkThreadData }) {
    super();
    this.port = options.workerData.port;
    threads.push(this);
  }

  unref(): void {}

  /** Read what was sent and take the next free item of the last call. */
  take(): number {
    this.receive();
    return Atomics.add(this.counters, WORK_COUNTERS.taken, 1);
  }

  receive(): void {
    for (let got: { message: IWorkMessage } | undefined; (got = receiveMessageOnPort(this.port)); ) {
      if (got.message !== null && "items" in got.message) {
        const { counters, ...rest } = got.message;
        this.counters = counters;
        this.read.push(rest);
      } else this.read.push(got.message);
    }
  }

  answer(answer: IWorkAnswer): void {
    this.port.postMessage(answer);
    Atomics.add(this.counters, WORK_COUNTERS.done, 1);
  }

  release(): void {
    this.port.close();
  }
}

const threads: StandInThread[] = [];
const { Worker } = workerThreads;

beforeEach((): void => {
  threads.length = 0;
  Object.assign(workerThreads, { Worker: StandInThread });
  syncBuiltinESMExports();
});

afterEach((): void => {
  for (const thread of threads) thread.release();
  vi.restoreAllMocks();
  Object.assign(workerThreads, { Worker });
  syncBuiltinESMExports();
});

/** Threads for a kind whose own work runs `during` with each item before it answers. */
function open(count: number, during: (item: number) => void): IWorkThreads {
  return openWorkThreads("program.cjs", {
    scale: (factor: number) => (item: number): string => {
      during(item);
      return `caller ${factor * item}`;
    },
  }, count);
}

describe("openWorkThreads", (): void => {
  test("answers in the order of the items, whoever does them and whoever ends first", (): void => {
    const { divide, close }: IWorkThreads = open(2, (item: number): void => {
      if (item !== 10) return;
      const [first, second]: StandInThread[] = threads;
      const taken: number[] = [first!.take(), second!.take(), first!.take()];
      assert.deepEqual(taken, [1, 2, 3]);
      second!.answer({ run: 0, index: 2, answer: "second 60" });
      first!.answer({ run: 0, index: 1, answer: "first 40" });
      first!.answer({ run: 0, index: 3, answer: "first 80" });
    });
    const double = divide("scale", 2);
    assert.equal(threads.length, 0, "threads start with the first work");
    assert.deepEqual(double([10, 20, 30, 40, 50]), [
      "caller 20", "first 40", "second 60", "first 80", "caller 100",
    ]);
    // What the items share is sent once, however many calls follow.
    assert.deepEqual(double([1, 2]), ["caller 2", "caller 4"]);
    assert.deepEqual(divide("scale", 3)([1, 2]), ["caller 3", "caller 6"]);
    close();
    assert.deepEqual(threads.map(({ file }): string => file), ["program.cjs", "program.cjs"]);
    for (const thread of threads) {
      thread.receive();
      assert.deepEqual(thread.read, [
        { share: 0, kind: "scale", shared: 2 },
        { share: 0, run: 0, items: [10, 20, 30, 40, 50] },
        { share: 0, run: 1, items: [1, 2] },
        { share: 1, kind: "scale", shared: 3 },
        { share: 1, run: 2, items: [1, 2] },
        null,
      ]);
    }
  });

  test("gives every thread the same bytes of an array and works with its own", (): void => {
    const own: Float64Array = Float64Array.of(2, 3);
    const seen: Float64Array[] = [];
    const { divide, close }: IWorkThreads = openWorkThreads("program.cjs", {
      weigh: ({ points }: { readonly points: Float64Array }) => (item: Int32Array): number => {
        seen.push(points);
        return points[item[0]!]!;
      },
    }, 2);
    assert.deepEqual(divide("weigh", { points: own })([Int32Array.of(1), Int32Array.of(0)]), [3, 2]);
    assert.ok(seen.every((points): boolean => points === own));
    const [first, second] = threads.map((thread) => {
      thread.receive();
      const [{ shared }, { items }] = thread.read as unknown as [
        { shared: { points: Float64Array } }, { items: Int32Array[] },
      ];
      return [shared.points, items[1]!] as const;
    });
    first![0][1] = 8;
    first![1][0] = 5;
    assert.deepEqual([...second![0], ...second![1], ...own], [2, 8, 5, 2, 3]);
    close();
  });

  test("sends an array that the items share with the shared part once, and one of their own again", (): void => {
    const points: Float64Array = Float64Array.of(2, 3);
    const own: Float64Array = Float64Array.of(5);
    const { divide, close }: IWorkThreads = openWorkThreads("program.cjs", {
      weigh: () => (item: { readonly points: Float64Array }): number => item.points[0]!,
    }, 1);
    const weigh = divide("weigh", { points });
    for (let run: number = 0; run < 2; ++run)
      assert.deepEqual(weigh([{ points }, { points: own }]), [2, 5]);
    const [thread] = threads;
    thread!.receive();
    const [{ shared }, first, second] = thread!.read as [
      { shared: { points: Float64Array } },
      ...{ items: { points: Float64Array }[] }[],
    ];
    // What one place of a shared memory gets, every view of that memory shows.
    shared.points[0] = 7;
    assert.deepEqual([first, second].map((run): number => run!.items[0]!.points[0]!), [7, 7]);
    first!.items[1]!.points[0] = 9;
    assert.equal(second!.items[1]!.points[0], 5);
    assert.deepEqual([...points, ...own], [2, 3, 5]);
    close();
  });

  test("throws what a thread threw, and takes nothing of that call into the next", (): void => {
    const thrown: unknown[] = [new RangeError("minus one"), "plain text"];
    const { divide, close }: IWorkThreads = open(1, (item: number): void => {
      if (item !== -1) return;
      const thread: StandInThread = threads[0]!;
      const [failed, late]: number[] = [thread.take(), thread.take()];
      const { run } = thread.read.at(-1) as { run: number };
      thread.answer({ run, index: failed!, error: thrown[run] });
      thread.answer({ run, index: late!, answer: "late" });
    });
    const run = divide("scale", 1);
    assert.throws((): unknown => run([-1, 5, 6]), { name: "RangeError", message: "minus one" });
    assert.throws((): unknown => run([-1, 5, 6]), { name: "Error", message: "plain text" });
    assert.deepEqual(run([1, 2, 3]), ["caller 1", "caller 2", "caller 3"]);
    close();
  });

  test("does the item of a thread that never answers once its patience ends", (): void => {
    const wait = vi.spyOn(Atomics, "wait").mockReturnValue("timed-out");
    const { divide, close }: IWorkThreads = open(1, (item: number): void => {
      if (item === 1) threads[0]!.take();
    });
    assert.deepEqual(divide("scale", 2)([1, 2, 3]), ["caller 2", "caller 4", "caller 6"]);
    // It waited for the third answer, for a minute at most.
    assert.deepEqual(wait.mock.calls.map((call: unknown[]): unknown[] => call.slice(1)), [[1, 2, 60_000]]);
    close();
  });

  test("works alone without threads or with one item, and refuses unknown work", (): void => {
    const alone: IWorkThreads = open(0, (): void => {});
    assert.deepEqual(alone.divide("scale", 2)([1, 2]), ["caller 2", "caller 4"]);
    const single: IWorkThreads = open(3, (): void => {});
    assert.deepEqual([single.divide("scale", 2)([]), single.divide("scale", 2)([7])], [[], ["caller 14"]]);
    assert.equal(threads.length, 0);
    assert.throws((): unknown => single.divide("other", 2), /No thread knows the work other\./u);
  });
});
