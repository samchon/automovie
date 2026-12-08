import type {
  IAutoMovieProfilePoint,
  IAutoMovieRegionTriangulation,
} from "@automovie/interface";

/*
 * Normalized local geometry shared by the wall, slab and support assemblers.
 */
/**
 * An admitted planar region in XZ metres.
 */
export interface IBuildingPlansRegion {
  /**
   * Canonically wound triangulation, with the planar Y component standing for
   * Z.
   */
  readonly region: IAutoMovieRegionTriangulation;

  /**
   * Outer ring followed by any holes, each in canonical winding.
   */
  readonly rings: IAutoMovieProfilePoint[][];

  /**
   * Rectangle center or an interior point of the largest triangle.
   */
  readonly anchor: IAutoMovieProfilePoint;

  /**
   * Min X and Z followed by Max X and Z, in metres.
   */
  readonly bounds: readonly [number, number, number, number];
}
