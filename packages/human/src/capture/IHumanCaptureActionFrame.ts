import type { IHumanCaptureAction } from "./IHumanCaptureAction";
import type { IHumanCaptureBodyRegion } from "./IHumanCaptureBodyRegion";
import type { IHumanCaptureBodyView } from "./IHumanCaptureBodyView";

/** A view of one action on the public subject's clock. */
export interface IHumanCaptureActionFrame {
  readonly action: IHumanCaptureAction;
  readonly view: IHumanCaptureBodyView;
  readonly focus: "mouth" | "tongue" | "face" | "body" | IHumanCaptureBodyRegion;
}
