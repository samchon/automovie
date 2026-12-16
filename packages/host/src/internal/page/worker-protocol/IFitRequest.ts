import type { IHumanSkinContactFieldTask } from "../IHumanSkinContactFieldTask";

/** Fit a static slice of regions on the shared rest surface. */
export interface IFitRequest {
  readonly type: "fit-regions";
  readonly batchId: number;
  readonly positions: Float64Array<SharedArrayBuffer>;
  readonly normals: Float64Array<SharedArrayBuffer>;
  readonly tasks: readonly IHumanSkinContactFieldTask[];
}
