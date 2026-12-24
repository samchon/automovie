import { receiveMessageOnPort } from "node:worker_threads";

import type { IWorkAnswer } from "./IWorkAnswer";
import type { IWorkKinds } from "./IWorkKinds";
import type { IWorkMessage } from "./IWorkMessage";
import type { IWorkThreadData } from "./IWorkThreadData";
import { WORK_COUNTERS } from "./WORK_COUNTERS";
import { prepareWork } from "./prepareWork";

/** Answer the work of `openWorkThreads` until it closes. */
export function serveWorkThread(
  kinds: IWorkKinds,
  { turn, port }: IWorkThreadData,
): void {
  const works: Map<number, (item: unknown) => unknown> = new Map();
  for (let seen: number = 0; ; ) {
    // The counter is read before the messages, so one that comes later wakes the thread again.
    const now: number = Atomics.load(turn, 0);
    for (
      let got: { message: IWorkMessage } | undefined;
      (got =
      receiveMessageOnPort(port));
    ) {
      const { message } = got;
      if (message === null) return port.close();
      if ("kind" in message) {
        const { share, kind, shared } = message;
        let work: ((item: unknown) => unknown) | undefined;
        works.set(share, (item: unknown): unknown =>
          (work ??= prepareWork(kinds, kind, shared))(item),
        );
        continue;
      }
      const { share, run, items, counters } = message;
      for (
        let index: number;
        (index =
        Atomics.add(counters, WORK_COUNTERS.taken, 1)) < items.length;
      ) {
        const answer: IWorkAnswer = { run, index };
        try {
          answer.answer = works.get(share)!(items[index]);
        } catch (error) {
          answer.error = error;
        }
        port.postMessage(answer);
        Atomics.add(counters, WORK_COUNTERS.done, 1);
        Atomics.notify(counters, WORK_COUNTERS.done);
      }
    }
    if (now === seen) Atomics.wait(turn, 0, now);
    seen = now;
  }
}
