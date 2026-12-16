import type { IWorkerReply } from "./IWorkerReply";

/** Detached piece results in assigned order. */
export interface IPiecesReply extends IWorkerReply {
  readonly pieces: readonly unknown[];
}
