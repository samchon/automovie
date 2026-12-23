/** A thread's answer to one item of one call, or the error that it threw. */
export interface IWorkAnswer {
  readonly run: number;
  readonly index: number;
  answer?: unknown;
  error?: unknown;
}
