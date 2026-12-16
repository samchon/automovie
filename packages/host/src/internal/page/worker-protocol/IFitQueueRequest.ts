import type { IQueuedFieldTask } from "./IQueuedFieldTask";

/** Claim region tasks from the shared queue. */
export interface IFitQueueRequest {
  readonly type: "fit-regions-queue";
  readonly batchId: number;
  readonly positions: Float64Array<SharedArrayBuffer>;
  readonly normals: Float64Array<SharedArrayBuffer>;
  readonly vertices: Int32Array<SharedArrayBuffer>;
  readonly tasks: readonly IQueuedFieldTask[];
}
