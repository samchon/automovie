import type { IAutoMovieMotionSample } from "@automovie/interface";
import type { IAutoMovieRenderDrawScene } from "@automovie/render";

import type { IHumanCaptureAction } from "./IHumanCaptureAction";
import type { IHumanCaptureActionFrame } from "./IHumanCaptureActionFrame";

/** Inspect authored and resolved controls without reconstructing them from captions. */
export interface IHumanCaptureActionScene extends IAutoMovieRenderDrawScene {
  /** One entry per instant, in camera order. */
  readonly frames: readonly Pick<IHumanCaptureActionFrame, "action" | "view">[];
  /** The sample after expression joints and gaze, before helper follow. */
  readonly samples: ReadonlyMap<IHumanCaptureAction, IAutoMovieMotionSample>;
}
