import type {
  IAutoMovieMotionHumanColliders,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A placed segment and its shapes' depths.
 */
export interface IPrepareWalkLegClearanceExcessPlaced {
  at: IAutoMovieMotionHumanColliders.IPlaced;
  depths: ((local: IAutoMovieVector3, floor: number) => number)[];
}
