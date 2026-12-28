import {
  MessageChannel,
  Worker,
  receiveMessageOnPort,
  type MessagePort,
} from "node:worker_threads";

import type { IWorkAnswer } from "./IWorkAnswer";
import type { IWorkKinds } from "./IWorkKinds";
import type { IWorkMessage } from "./IWorkMessage";
import type { IWorkThreadData } from "./IWorkThreadData";
import type { IWorkThreads } from "./IWorkThreads";
import { WORK_COUNTERS } from "./WORK_COUNTERS";
import { prepareWork } from "./prepareWork";
import { shareArrays } from "./shareArrays";

/**
 * Divide work among threads that run `file` again, for a caller that waits.
 *
 * A synchronous calculation can not wait for messages, so its threads meet it on
 * shared counters. The caller works too: items that no thread has taken, while
 * the threads still start or do something else, are its own. Each side takes the
 * next free item, and the answers come back in the order of the items, so the
 * number of threads decides no result.
 *
 * @param count How many threads work beside the caller. They start with the
 *   first work.
 */
export function openWorkThreads(
  file: string,
  kinds: IWorkKinds,
  count: number,
): IWorkThreads {
  const turn: Int32Array = new Int32Array(new SharedArrayBuffer(4));
  const ports: MessagePort[] = [];
  let shares: number = 0;
  let runs: number = 0;
  return {
    divide: (
      kind: string,
      shared: unknown,
    ): ((
      items: readonly unknown[],
    ) => unknown[]) => {
      const share: number = shares++;
      const own: (item: unknown) => unknown = prepareWork(kinds, kind, shared);
      /** The shared part as the threads hold it, once they have it. */
      let common: Map<object, unknown> | undefined;
      return (items: readonly unknown[]): unknown[] => {
        if (items.length < 2 || count < 1) return items.map(own);
        if (ports.length === 0) start();
        if (common === undefined) {
          common = new Map();
          send({ share, kind, shared: shareArrays(shared, common) });
        }
        // Every call has its own counters, so a thread that comes late takes nothing of a later one.
        const counters: Int32Array = new Int32Array(new SharedArrayBuffer(8));
        const run: number = runs++;
        send({
          share,
          run,
          items: shareArrays(items, undefined, common) as readonly unknown[],
          counters,
        });
        Atomics.add(turn, 0, 1);
        Atomics.notify(turn, 0);
        const answers: unknown[] = new Array<unknown>(items.length);
        const missing: Set<number> = new Set(items.keys());
        for (
          let i: number;
          (i = Atomics.add(counters, WORK_COUNTERS.taken, 1)) < items.length;
        ) {
          answers[i] = own(items[i]);
          missing.delete(i);
          Atomics.add(counters, WORK_COUNTERS.done, 1);
        }
        for (
          let done: number;
          (done = Atomics.load(counters, WORK_COUNTERS.done)) < items.length;
        )
          // A thread that died gives no answer, and nothing else would tell.
          if (
            Atomics.wait(counters, WORK_COUNTERS.done, done, PATIENCE) === "timed-out"
          )
            break;
        for (const port of ports)
          for (
            let got: { message: IWorkAnswer } | undefined;
            (got = receiveMessageOnPort(port));
          ) {
            const { run: of, index, answer, error }: IWorkAnswer = got.message;
            if (of !== run) continue;
            if (error !== undefined)
              throw error instanceof Error ? error : new Error(String(error));
            answers[index] = answer;
            missing.delete(index);
          }
        for (const i of missing) answers[i] = own(items[i]);
        return answers;
      };
    },
    close: (): void => {
      send(null);
      Atomics.add(turn, 0, 1);
      Atomics.notify(turn, 0);
      ports.length = 0;
    },
  };

  function start(): void {
    for (let i: number = 0; i < count; ++i) {
      const { port1, port2 }: MessageChannel = new MessageChannel();
      const workerData: IWorkThreadData = { turn, port: port2 };
      const worker: Worker = new Worker(file, {
        workerData,
        transferList: [port2],
      });
      // The caller does what a thread leaves, so a thread's end is no failure of the work.
      worker.on("error", (error: unknown): void =>
        console.error("work thread:", error),
      );
      worker.unref();
      port1.unref();
      ports.push(port1);
    }
  }

  function send(message: IWorkMessage): void {
    for (const port of ports) port.postMessage(message);
  }
}

/** Milliseconds that no thread may take over one item before the caller does it. */
const PATIENCE: number = 60_000;
