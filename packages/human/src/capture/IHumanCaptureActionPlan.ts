import type { IHumanCaptureActionFrame } from "./IHumanCaptureActionFrame";
import type { IHumanCaptureBodyFrame } from "./IHumanCaptureBodyFrame";

/** Camera order and the distinct body poses that determine the view sphere. */
export interface IHumanCaptureActionPlan {
  readonly frames: IHumanCaptureActionFrame[];
  readonly sweep: Pick<IHumanCaptureBodyFrame, "entry" | "entryIndex">[];
}
