import type {
  IAutoMoviePlanarPoint,
  IAutoMovieRegionRing,
  IAutoMovieRegionTriangulation,
} from "@automovie/interface";

import { mergeConvexPolygons } from "../../planar-region/mergeConvexPolygons";
import type { ITerrainArea } from "./ITerrainArea";

/** An area of the plan from its triangles. */
export function planTerrainArea(
  region: IAutoMovieRegionTriangulation,
): ITerrainArea {
  const { points, rings, triangles } = region;
  const [outer, ...holes]: IAutoMoviePlanarPoint[][] = rings.map(
    ({ start, count }: IAutoMovieRegionRing): IAutoMoviePlanarPoint[] =>
      points.slice(start, start + count),
  );
  return {
    outer: outer!,
    holes: holes.map(
      (ring: IAutoMoviePlanarPoint[]): IAutoMoviePlanarPoint[] =>
        ring.reverse(),
    ),
    pieces: mergeConvexPolygons(points, triangles).map(
      (piece: number[]): IAutoMoviePlanarPoint[] =>
        piece.map((at: number): IAutoMoviePlanarPoint => points[at]!),
    ),
  };
}
