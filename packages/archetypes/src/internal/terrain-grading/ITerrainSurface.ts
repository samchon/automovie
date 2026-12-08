import type {
  IAutoMovieHeightRule,
  IAutoMovieSurface,
} from "@automovie/interface";

/**
 * A terrain surface, which always stands on its own height rule.
 */
export interface ITerrainSurface extends IAutoMovieSurface {
  /**
   * The surface's height rule.
   */
  height: IAutoMovieHeightRule;
}
