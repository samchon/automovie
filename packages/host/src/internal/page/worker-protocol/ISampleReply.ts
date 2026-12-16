import type { IHumanSkinContactSampleResult } from "../IHumanSkinContactSampleResult";
import type { IWorkerReply } from "./IWorkerReply";

/** Angle results and optional transfer accounting. */
export interface ISampleReply extends IWorkerReply {
  readonly results: IHumanSkinContactSampleResult[];
  readonly transferredBuffers?: number;
}
