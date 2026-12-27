import assert from "node:assert/strict";
import { MessageChannel, receiveMessageOnPort } from "node:worker_threads";
import { describe, test } from "vitest";

import type { IWorkAnswer } from "./IWorkAnswer";
import type { IWorkMessage } from "./IWorkMessage";
import { serveWorkThread } from "./serveWorkThread";

/** Serve messages that all came before the thread, ending with the close, and read its answers. */
function serve(messages: readonly IWorkMessage[], prepared: number[]): IWorkAnswer[] {
  const { port1, port2 }: MessageChannel = new MessageChannel();
  for (const message of [...messages, null]) port1.postMessage(message);
  serveWorkThread({
    scale: (factor: number) => {
      prepared.push(factor);
      return (item: number): number => {
        if (item < 0) throw new RangeError(`below zero: ${item}`);
        return factor * item;
      };
    },
  }, { turn: new Int32Array(new SharedArrayBuffer(4)), port: port2 });
  const answers: IWorkAnswer[] = [];
  for (let got: { message: IWorkAnswer } | undefined; (got = receiveMessageOnPort(port1)); )
    answers.push(got.message);
  port1.close();
  return answers;
}

/** The counters of a call of which `taken` items are taken and `done` answered. */
function counters(taken: number, done: number): Int32Array {
  const counts: Int32Array = new Int32Array(new SharedArrayBuffer(8));
  counts.set([taken, done]);
  return counts;
}

describe("serveWorkThread", (): void => {
  test("answers the items that nobody has taken, with the share of their call", (): void => {
    const prepared: number[] = [];
    const [first, second, spent]: Int32Array[] = [counters(1, 0), counters(0, 0), counters(3, 3)];
    assert.deepEqual(
      serve([
        { share: 0, kind: "scale", shared: 2 },
        { share: 1, kind: "scale", shared: 5 },
        { share: 2, kind: "scale", shared: 9 },
        { share: 0, run: 0, items: [10, 20, 30], counters: first! },
        { share: 1, run: 1, items: [3], counters: second! },
        { share: 2, run: 2, items: [7, 7, 7], counters: spent! },
      ], prepared),
      [
        { run: 0, index: 1, answer: 40 },
        { run: 0, index: 2, answer: 60 },
        { run: 1, index: 0, answer: 15 },
      ],
    );
    assert.deepEqual([first![1], second![1], spent![1]], [2, 1, 3]);
    // Each share is prepared once, and one whose items are all taken never.
    assert.deepEqual(prepared, [2, 5]);
  });

  test("answers an item that fails with its error and does the next", (): void => {
    const counts: Int32Array = counters(0, 0);
    const [failed, next, unknown]: IWorkAnswer[] = serve([
      { share: 0, kind: "scale", shared: 2 },
      { share: 1, kind: "other", shared: 2 },
      { share: 0, run: 0, items: [-1, 4], counters: counts },
      { share: 1, run: 1, items: [4], counters: counters(0, 0) },
    ], []);
    assert.deepEqual([failed!.index, (failed!.error as Error).name, (failed!.error as Error).message], [
      0, "RangeError", "below zero: -1",
    ]);
    assert.deepEqual(next, { run: 0, index: 1, answer: 8 });
    assert.match((unknown!.error as Error).message, /No thread knows the work other\./u);
    assert.equal(counts[1], 2);
  });
});
