import type {
  IAutoMovieHeightRule,
  IAutoMoviePlanarPoint,
} from "@automovie/interface";

/** A ring of plan points as the corners that graded ground is stated in. */
export function readTerrainCorners(
  ring: readonly IAutoMoviePlanarPoint[],
): IAutoMovieHeightRule.IBedCorner[] {
  return ring.map(
    ({ x, y }: IAutoMoviePlanarPoint): IAutoMovieHeightRule.IBedCorner => ({
      x,
      z: y,
    }),
  );
}
