import type {
  IAutoMoviePropSupportFace,
  IAutoMovieVector3,
} from "@automovie/interface";

/* One face with the keys it is ordered by. */
export interface IOrderedFace {
  /**
   * The hull's first vertex.
   */
  first: IAutoMovieVector3;

  /**
   * The face's height at that vertex.
   */
  level: number;

  /**
   * The face.
   */
  face: IAutoMoviePropSupportFace;
}
