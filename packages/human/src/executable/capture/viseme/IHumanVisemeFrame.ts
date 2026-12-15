import type { AutoMovieViseme } from "@automovie/interface";

import type { IHumanCaptureAction } from "../IHumanCaptureAction";
import type { IHumanCaptureBodyView } from "../IHumanCaptureBodyView";
import type { IHumanCaptureFraming } from "../IHumanCaptureFraming";

/** A spoken instant, its camera and any isolated articulation to inspect. */
export interface IHumanVisemeFrame {
  action: IHumanCaptureAction;
  label: string;
  inspect?: AutoMovieViseme;
  view: IHumanCaptureBodyView;
  framing: IHumanCaptureFraming;
}
