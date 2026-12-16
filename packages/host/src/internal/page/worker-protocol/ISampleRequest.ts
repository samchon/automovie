import type { IHumanSkinContactSampleRequest } from "../IHumanSkinContactSampleRequest";

/** Evaluate a contiguous request slice against the bound bake. */
export interface ISampleRequest {
  readonly type: "sample-wave";
  readonly batchId: number;
  readonly requests: readonly IHumanSkinContactSampleRequest[];
  readonly profile?: boolean;
}
