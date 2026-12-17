import type {
  IAutoMovieHeightRule,
  IAutoMoviePlanarPoint,
} from "@automovie/interface";

/** A convex piece of a path: one leg, or the level landing at a bend. */
export interface ITerrainPathPiece {
  /** The leg's index, or `null` for a landing. */
  readonly leg: number | null;

  /** Its corners, counterclockwise as planar points. */
  readonly polygon: readonly IAutoMoviePlanarPoint[];

  /** Its height. */
  readonly height: IAutoMovieHeightRule.IPlane;
}
