import {
  AutoMovieGeometryMath,
  AutoMovieGeometryMeshTopologyOperations,
} from "@automovie/geometry";
import type { IAutoMovieMesh } from "@automovie/interface";

import type { IProjectedClearanceTriangle } from "./IProjectedClearanceTriangle";

const overflowsBinary64 = AutoMovieGeometryMath.overflowsBinary64;
const orient2d = AutoMovieGeometryMath.orient2d;
const triangleIndicesOf = AutoMovieGeometryMeshTopologyOperations.triangleIndicesOf;

/*
 * Admit a mesh and project each of its triangles.
 */
export function triangles(
  mesh: IAutoMovieMesh,
  axes: readonly number[],
): IProjectedClearanceTriangle[] {
  const indices: number[] = triangleIndicesOf(
    mesh,
    "Mesh clearance (complete triangle buffers)",
  );
  const result: IProjectedClearanceTriangle[] = [];
  for (let i: number = 0; i < indices.length; i += 3) {
    const vertices: number[] = indices.slice(i, i + 3);
    const points: number[][] = vertices.map((id: number): number[] =>
      axes.map(
        (component: number): number => mesh.positions[3 * id + component]!,
      ),
    );
    const a: number[] = points[0]!;
    const b: number[] = points[1]!;
    const c: number[] = points[2]!;
    const area: number = orient2d(a, b, c);
    if (overflowsBinary64(area))
      throw new Error("Mesh clearance projected area must remain finite.");
    result.push({
      points,
      vertices,
      ordinal: i / 3,
      area,
      bounds: [
        Math.min(a[0]!, b[0]!, c[0]!),
        Math.min(a[1]!, b[1]!, c[1]!),
        Math.max(a[0]!, b[0]!, c[0]!),
        Math.max(a[1]!, b[1]!, c[1]!),
      ],
    });
  }
  return result;
}
