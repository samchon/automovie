import type { IAutoMovieMotionHumanColliders } from "@automovie/interface";

/**
 * A neutral segment and its bone's place in the posed list.
 */
export interface IHumanColliderPlacementIndexed<Prepared> {
  segment: IAutoMovieMotionHumanColliders.ISegment;
  index: number;
  prepared: Prepared;
}
