import type {
  IAutoMovieProfilePoint,
  IAutoMovieRegionTriangulation,
} from "@automovie/interface";

/**
 * Three corners from the admitted triangulation, starting at one index offset.
 */
export function buildingTriangle(
  region: IAutoMovieRegionTriangulation,
  offset: number,
): readonly [
  IAutoMovieProfilePoint,
  IAutoMovieProfilePoint,
  IAutoMovieProfilePoint,
] {
  return [
    region.points[region.triangles[offset]!]!,
    region.points[region.triangles[offset + 1]!]!,
    region.points[region.triangles[offset + 2]!]!,
  ];
}
