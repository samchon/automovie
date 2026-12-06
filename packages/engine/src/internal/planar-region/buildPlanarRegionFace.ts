import type {
  IAutoMovieMesh,
  IAutoMoviePlanarRegion,
  IAutoMovieRegionTriangulation,
} from "@automovie/interface";

import { triangulateRegion } from "./triangulateRegion";

/** A flat face mesh of a region in its XY plane, facing +Z, UVs in metres. */
export function buildPlanarRegionFace(
  props: IAutoMoviePlanarRegion,
): IAutoMovieMesh {
  const region: IAutoMovieRegionTriangulation = triangulateRegion(
    props.outer,
    props.holes ?? [],
    "polygon",
  );
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  for (const point of region.points) {
    positions.push(point.x, point.y, 0);
    normals.push(0, 0, 1);
    uvs.push(point.x, point.y);
  }
  return {
    positions,
    normals,
    uvs,
    indices: region.triangles,
    skin: null,
  };
}
