import type { IAutoMovieRenderDrawScene } from "@automovie/render";

import type { IHumanCaptureShot } from "./IHumanCaptureShot";

/** Inspect authored controls without reconstructing them from captions. */
export interface IHumanCaptureActionScene extends IAutoMovieRenderDrawScene {
  /** One entry per instant, in camera order. */
  readonly frames: readonly Pick<IHumanCaptureShot, "action" | "view">[];
}
