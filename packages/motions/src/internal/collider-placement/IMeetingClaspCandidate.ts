import type {
  IAutoMovieMotionHumanGrasp,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanColliderPlacementPlaced } from "./IHumanColliderPlacementPlaced";

/** One reached turn and its displayed material colliders. */
export interface IMeetingClaspCandidate {
  reach: IAutoMovieMotionHumanGrasp.IReach;
  palm: IAutoMovieVector3;
  segments: readonly IHumanColliderPlacementPlaced[];
}
