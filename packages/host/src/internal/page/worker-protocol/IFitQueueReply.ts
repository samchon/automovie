import type { IQueuedFitReplyItem } from "./IQueuedFitReplyItem";
import type { IWorkerReply } from "./IWorkerReply";

/** Completed region fits tagged with their original indices. */
export interface IFitQueueReply extends IWorkerReply {
  readonly items: readonly IQueuedFitReplyItem[];
}
