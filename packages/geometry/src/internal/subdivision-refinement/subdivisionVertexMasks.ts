import type {
  IAutoMovieSubdivisionTopology,
  IAutoMovieSubdivisionVertexMask,
} from "@automovie/interface";

import { subdivisionVertexMask } from "./subdivisionVertexMask";

/** The refinement mask of every vertex, over its fans of edges and faces. */
export function subdivisionVertexMasks(
  { vertexCount, edgeSharpness, fanEdgeOffsets, fanEdges, fanCornerOffsets }: Pick<
    IAutoMovieSubdivisionTopology,
    "vertexCount" | "edgeSharpness" | "fanEdgeOffsets" | "fanEdges" | "fanCornerOffsets"
  >,
): IAutoMovieSubdivisionVertexMask[] {
  const masks: IAutoMovieSubdivisionVertexMask[] =
    new Array<IAutoMovieSubdivisionVertexMask>(vertexCount);
  const sharpness: number[] = [];
  for (let v: number = 0; v < vertexCount; ++v) {
    const start: number = fanEdgeOffsets[v]!;
    const count: number = fanEdgeOffsets[v + 1]! - start;
    sharpness.length = count;
    for (let i: number = 0; i < count; ++i)
      sharpness[i] = edgeSharpness[fanEdges[start + i]!]!;
    masks[v] = subdivisionVertexMask(
      sharpness,
      fanCornerOffsets[v + 1]! - fanCornerOffsets[v]!,
    );
  }
  return masks;
}
