import {
  AutoMovieGeometryMeshInspectionOperations,
  AutoMovieGeometrySubdivisionLimitOperations,
} from "@automovie/geometry";
import type { IAutoMovieSubdivisionStencilTable } from "@automovie/interface";

import type { IHumanFaceUnits } from "./IHumanFaceUnits";
import type { IHumanFaceUnitsSubdivision } from "./IHumanFaceUnitsSubdivision";

/**
 * Subdivide HM08's sampled region, so that a target's shifts read on it vary
 * smoothly across HM08's polygon edges.
 *
 * MakeHuman shows HM08 and its targets through a subdivided proxy. On HM08's own
 * coarse polygons a shift turns at every edge, and a skin many times denser
 * shades each such turn as a crease.
 *
 * The region is every polygon with a vertex outside HM08's oral cavity. So the
 * eyes' openings and the mouth's rim are borders, and neither lip nor lid reads
 * the other's polygons.
 *
 * @param units HM08's region.
 * @param laid The region's vertices where they lie on the face, XYZ triples.
 * @param levels The number of subdivisions, at least one.
 */
export function refineHumanFaceUnits(
  units: IHumanFaceUnits,
  laid: Float64Array,
  levels: number,
): IHumanFaceUnitsSubdivision {
  const faces: number[][] = [];
  const parents: number[] = [];
  for (let f: number = 0; f + 1 < units.polygonStarts.length; ++f) {
    const face: number[] = Array.from(
      units.polygons.subarray(
        units.polygonStarts[f]!,
        units.polygonStarts[f + 1]!,
      ),
    );
    if (face.every((v: number): boolean => (units.flags[v]! & 3) !== 0))
      continue;
    faces.push(face);
    // A polygon leaves a quad at each corner, and a quad four, in its place.
    for (let q: number = 0; q < face.length * 4 ** (levels - 1); ++q)
      parents.push(f);
  }
  const { vertices, rows }: AutoMovieGeometryMeshInspectionOperations.ICompactMeshVertices =
    AutoMovieGeometryMeshInspectionOperations.compactMeshVertices(
      units.vertexCount,
      faces.flat(),
    );
  const cage: number[] = [];
  for (const v of vertices)
    cage.push(laid[3 * v]!, laid[3 * v + 1]!, laid[3 * v + 2]!);
  const table: IAutoMovieSubdivisionStencilTable =
    AutoMovieGeometrySubdivisionLimitOperations.refineSubdivisionCage({
      cage: {
        positions: cage,
        faces: faces.map((face: number[]): number[] =>
          face.map((v: number): number => rows[v]!),
        ),
      },
      levels,
      projectToLimit: false,
    });
  const positions: Float64Array = new Float64Array(
    3 * table.refinedVertexCount,
  );
  AutoMovieGeometrySubdivisionLimitOperations.evaluateSubdivisionStencilTable(
    table,
    cage,
    positions,
  );
  return {
    vertexCount: table.refinedVertexCount,
    positions,
    quads: table.quads,
    parents: Int32Array.from(parents),
    stencilStarts: table.offsets,
    stencilSources: table.indices.map((row: number): number => vertices[row]!),
    stencilWeights: table.weights,
  };
}
