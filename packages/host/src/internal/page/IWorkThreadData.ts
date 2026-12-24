import type { MessagePort } from "node:worker_threads";

/** What a thread of `openWorkThreads` starts with. */
export interface IWorkThreadData {
  /** Counts the times that something was sent, and wakes the thread. */
  readonly turn: Int32Array;
  readonly port: MessagePort;
}
