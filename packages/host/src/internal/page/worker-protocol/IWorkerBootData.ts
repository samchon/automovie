import type { MessagePort } from "node:worker_threads";

/** Shared control state and ports transferred at worker startup. */
export interface IWorkerBootData {
  readonly kind: "automovie-human-contact-worker";
  readonly workerId: number;
  readonly control: SharedArrayBuffer;
  readonly requestPort?: MessagePort;
  readonly replyPort: MessagePort;
}
