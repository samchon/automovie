import type {
  IAutoMovieMotionHumanColliders,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

/**
 * The body with the two segments placed at a candidate.
 */
export interface IPlacement {
  /**
   * The two segments' bones.
   */
  bones: IAutoMovieResolvedBones;

  /**
   * Every part.
   */
  placed: IAutoMovieMotionHumanColliders.IPlaced[];
}
