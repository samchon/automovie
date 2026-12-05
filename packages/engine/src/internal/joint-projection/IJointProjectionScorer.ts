import type {
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { IJointProjectionClamp } from "./IJointProjectionClamp";
import type { IJointProjectionEvaluation } from "./IJointProjectionEvaluation";

/**
 * Rank a box projector query's admitted candidate pairs and return the
 * nearest-reference winner among those tied with the best dot.
 */
export interface IJointProjectionScorer {
  (
    local: IAutoMovieQuaternion,
    reference: IAutoMovieJointPose,
    pairs: readonly number[],
    clamp: IJointProjectionClamp,
    requested: boolean,
  ): IJointProjectionEvaluation;
}
