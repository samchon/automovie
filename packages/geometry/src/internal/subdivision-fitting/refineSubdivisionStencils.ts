import type {
  IAutoMovieSubdivisionTopology,
  IAutoMovieSubdivisionVertexMask,
} from "@automovie/interface";

import { subdivisionEdgeSmoothness } from "../subdivision-refinement/subdivisionEdgeSmoothness";
import { subdivisionVertexMasks } from "../subdivision-refinement/subdivisionVertexMasks";
import type { ISubdivisionRowWriter } from "./ISubdivisionRowWriter";
import type { ISubdivisionStencilRows } from "./ISubdivisionStencilRows";
import { prepareSubdivisionRowWriter } from "./prepareSubdivisionRowWriter";

/**
 * Compose one Catmull-Clark step with a packed table of stencil rows.
 *
 * Rows of the result follow the refined level: old vertices, then edges, then
 * faces. Its columns are those of the source table.
 */
export function refineSubdivisionStencils(
  topology: IAutoMovieSubdivisionTopology,
  source: ISubdivisionStencilRows,
): ISubdivisionStencilRows {
  const {
    vertexCount, faceOffsets, faceVertices, edgeVertices, edgeCorners, edgeSharpness,
    cornerFaces, fanEdgeOffsets, fanEdges, fanCornerOffsets, fanCorners,
  }: typeof topology = topology;
  const edgeCount: number = edgeSharpness.length;
  const faceCount: number = faceOffsets.length - 1;
  const { columnCount }: typeof source = source;

  // Vertices and edges read the face rows, which stand last in the result.
  const centres: ISubdivisionRowWriter =
    prepareSubdivisionRowWriter(faceCount, columnCount, faceCount * 8);
  for (let f: number = 0; f < faceCount; ++f) {
    const begin: number = faceOffsets[f]!;
    const end: number = faceOffsets[f + 1]!;
    for (let c: number = begin; c < end; ++c)
      centres.add(source, faceVertices[c]!, 1 / (end - begin));
    centres.end();
  }
  const faces: ISubdivisionStencilRows = centres.rows();

  const out: ISubdivisionRowWriter = prepareSubdivisionRowWriter(
    vertexCount + edgeCount + faceCount,
    columnCount,
    faces.indices.length * 4,
  );
  for (const [v, mask] of subdivisionVertexMasks(topology).entries()) {
    const { vertex, edges, faces: around }: IAutoMovieSubdivisionVertexMask = mask;
    out.add(source, v, vertex);
    for (let k: number = 0; k < edges.length; ++k) {
      const e: number = fanEdges[fanEdgeOffsets[v]! + k]!;
      out.add(source, edgeVertices[2 * e]! + edgeVertices[2 * e + 1]! - v, edges[k]!);
    }
    for (let k: number = 0; k < around.length; ++k)
      out.add(faces, cornerFaces[fanCorners[fanCornerOffsets[v]! + k]!]!, around[k]!);
    out.end();
  }
  for (let e: number = 0; e < edgeCount; ++e) {
    const smooth: number = subdivisionEdgeSmoothness(edgeSharpness[e]!);
    for (const end of [0, 1])
      out.add(source, edgeVertices[2 * e + end]!, (2 - smooth) / 4);
    if (smooth !== 0)
      for (const side of [0, 1])
        out.add(faces, cornerFaces[edgeCorners[2 * e + side]!]!, smooth / 4);
    out.end();
  }
  for (let f: number = 0; f < faceCount; ++f) {
    out.add(faces, f, 1);
    out.end();
  }
  return out.rows();
}
