import { IAutoMovieKeyframe } from "@automovie/interface";

import type { IEffectorResidual } from "./IEffectorResidual";

/**
 * A frame as it is corrected, with its pinned effectors' residuals.
 */
export interface ICorrectedFrame {
  keyframe: IAutoMovieKeyframe;
  residuals: IEffectorResidual[];
}
