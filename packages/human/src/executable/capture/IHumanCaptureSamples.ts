import type { IAutoMovieMotionSample } from "@automovie/interface";

import type { IHumanCaptureAction } from "./IHumanCaptureAction";

/** What a drawn person takes for each action. */
export interface IHumanCaptureSamples {
  /** The sample after expression joints and gaze, before helper follow. */
  readonly samples: ReadonlyMap<IHumanCaptureAction, IAutoMovieMotionSample>;

  /** The weight of each morph target by name. A target without one is at rest. */
  readonly weights: ReadonlyMap<IHumanCaptureAction, ReadonlyMap<string, number>>;
}
