import type { IHumanCaptureAction } from "./IHumanCaptureAction";
import type { IHumanCaptureBodyView } from "./IHumanCaptureBodyView";
import type { IHumanCaptureRegion } from "./IHumanCaptureRegion";

/** One picture of a survey. */
export interface IHumanCaptureShot {
  readonly action: IHumanCaptureAction;
  readonly region: "body" | "figure" | "mouth" | "tongue" | IHumanCaptureRegion;
  readonly view: IHumanCaptureBodyView;

  /** Names the action, the region and the view. */
  readonly label: string;
}
