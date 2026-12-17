import type { IAutoMoviePlanarPoint } from "@automovie/interface";

/** An admitted area of the plan with its convex pieces, all counterclockwise. */
export interface ITerrainArea {
  /** Its outer ring. */
  readonly outer: readonly IAutoMoviePlanarPoint[];

  /** The rings of its holes. */
  readonly holes: readonly (readonly IAutoMoviePlanarPoint[])[];

  /** Convex polygons that make it up. */
  readonly pieces: readonly (readonly IAutoMoviePlanarPoint[])[];
}
