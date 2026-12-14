import type { AutoMovieCorePhysics } from "@automovie/core";
import type { IAutoMovieMotionHumanColliders } from "@automovie/interface";

/**
 * One shape of the pelvis against one of the neck: their poses and the
 * prepared distance between them.
 */
export interface IPair {
  pose: IAutoMovieMotionHumanColliders.IPlaced["pose"];
  other: IAutoMovieMotionHumanColliders.IPlaced["pose"];
  distance: ReturnType<
    typeof AutoMovieCorePhysics.preparePhysicalShapePairDistance
  >;
}
