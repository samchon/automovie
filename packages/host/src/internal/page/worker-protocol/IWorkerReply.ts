/** Completion status for startup or a numbered batch. */
export interface IWorkerReply {
  readonly ok: boolean;
  readonly batchId?: number;
  readonly error?: string;
}
