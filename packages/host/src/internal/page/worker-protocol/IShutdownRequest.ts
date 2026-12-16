/** Terminate the worker after all batches have drained. */
export interface IShutdownRequest {
  readonly type: "shutdown";
}
