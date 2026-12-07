import type {
  IAutoMovieModelPart,
  IAutoMovieTransform,
} from "@automovie/interface";

/**
 * A source part admitted with a placed transform.
 */
export interface IQuadrupedRestPlacedPart extends IAutoMovieModelPart {
  /**
   * Its placed rigid transform.
   */
  transform: IAutoMovieTransform;
}
