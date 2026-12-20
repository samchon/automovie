import { AutoMovieGeometryMeshTopologyOperations } from "@automovie/geometry";
import type {
  IAutoMovieMesh,
  IAutoMovieMeshWinding,
} from "@automovie/interface";

import { prepareMeshGapSurface } from "../mesh-separation/prepareMeshGapSurface";

import { AutoMovieGeometryMeshInspectionOperations as SharedMeshInspection } from "@automovie/geometry";
const createMeshWindingQuery = SharedMeshInspection.createMeshWindingQuery;
import type { IBoundsResult } from "./IBoundsResult";
import type { IPlacedContactPart } from "./IPlacedContactPart";
import { bounds } from "./bounds";

const triangleIndicesOf = AutoMovieGeometryMeshTopologyOperations.triangleIndicesOf;

/*
 * Survey one placed part, refusing it, by name, when it has no triangle.
 */
export function surveyed(
  id: string,
  label: string,
  mesh: IAutoMovieMesh,
): IPlacedContactPart {
  const indices: number[] = triangleIndicesOf(mesh, label);
  if (indices.length === 0) throw new Error(`${label} has no triangle`);
  const p: number[] = mesh.positions;
  const { low, high }: IBoundsResult = bounds(mesh);
  const centroids: number[][] = [];
  const areas: number[] = [];
  let area: number = 0;
  for (let at: number = 0; at < indices.length; at += 3) {
    const a: number = indices[at]! * 3;
    const b: number = indices[at + 1]! * 3;
    const c: number = indices[at + 2]! * 3;
    centroids.push(
      [0, 1, 2].map(
        (axis: number): number =>
          (p[a + axis]! + p[b + axis]! + p[c + axis]!) / 3,
      ),
    );
    const ab: number[] = [0, 1, 2].map(
      (axis: number): number => p[b + axis]! - p[a + axis]!,
    );
    const ac: number[] = [0, 1, 2].map(
      (axis: number): number => p[c + axis]! - p[a + axis]!,
    );
    const size: number =
      Math.hypot(
        ab[1]! * ac[2]! - ab[2]! * ac[1]!,
        ab[2]! * ac[0]! - ab[0]! * ac[2]!,
        ab[0]! * ac[1]! - ab[1]! * ac[0]!,
      ) / 2;
    areas.push(size);
    area += size;
  }
  const query: (point: readonly number[]) => IAutoMovieMeshWinding =
    createMeshWindingQuery(mesh);
  return {
    id,
    mesh,
    low,
    high,
    centroids,
    areas,
    area,
    surface: prepareMeshGapSurface(mesh, label),
    winding: query,
  };
}
