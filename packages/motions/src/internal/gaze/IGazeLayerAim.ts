import type { IAutoMovieMotionHumanGaze } from "@automovie/interface";

import type { IGazeLayerStage } from "./IGazeLayerStage";

/**
 * A stage and the weights it aims with.
 */
export interface IGazeLayerAim {
  stage: IGazeLayerStage;
  weights: IAutoMovieMotionHumanGaze.IAimWeights;
}
