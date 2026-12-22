import type {
  IAutoMovieSubdivisionTopology,
  IAutoMovieSubdivisionVertexMask,
} from "@automovie/interface";

import { subdivisionEdgeSmoothness } from "../subdivision-refinement/subdivisionEdgeSmoothness";
import { subdivisionVertexMask } from "../subdivision-refinement/subdivisionVertexMask";

export function refineSubdivisionStencils(
  topology: IAutoMovieSubdivisionTopology,
  source: ReadonlyArray<ReadonlyMap<number, number>>,
): Array<Map<number, number>> {
  const count: number = topology.vertexCount;
  const edges: number = topology.edgeSharpness.length;
  const faceBase: number = count + edges;
  const output: Array<Map<number, number>> = Array.from(
    { length: faceBase + topology.faceOffsets.length - 1 },
    (): Map<number, number> => new Map(),
  );
  function add(
    row: Map<number, number>,
    input: ReadonlyMap<number, number>,
    weight: number,
  ): void {
    if (weight === 0) return;
    for (const [index, value] of input) {
      const prev: number | undefined = row.get(index);
      row.set(index, prev === undefined ? value * weight : prev + value * weight);
    }
  }
  const faceOffsets: number[] = topology.faceOffsets;
  const faceVertices: number[] = topology.faceVertices;
  const edgeSharpness: number[] = topology.edgeSharpness;
  const edgeVertices: number[] = topology.edgeVertices;
  const edgeCorners: number[] = topology.edgeCorners;
  const cornerFaces: number[] = topology.cornerFaces;
  const fanEdgesAll: number[] = topology.fanEdges;
  const fanEdgeOffsets: number[] = topology.fanEdgeOffsets;
  const fanCornersAll: number[] = topology.fanCorners;
  const fanCornerOffsets: number[] = topology.fanCornerOffsets;
  for (let f: number = 0; f < faceOffsets.length - 1; f++) {
    const begin: number = faceOffsets[f]!;
    const end: number = faceOffsets[f + 1]!;
    const weight: number = 1 / (end - begin);
    const row: Map<number, number> = output[faceBase + f]!;
    for (let c: number = begin; c < end; c++)
      add(row, source[faceVertices[c]!]!, weight);
  }
  for (let e: number = 0; e < edges; e++) {
    const smooth: number = subdivisionEdgeSmoothness(edgeSharpness[e]!);
    const row: Map<number, number> = output[count + e]!;
    const endpoint: number = (2 - smooth) / 4;
    add(row, source[edgeVertices[2 * e]!]!, endpoint);
    add(row, source[edgeVertices[2 * e + 1]!]!, endpoint);
    if (smooth !== 0) {
      const face: number = smooth / 4;
      add(row, output[faceBase + cornerFaces[edgeCorners[2 * e]!]!]!, face);
      add(
        row,
        output[faceBase + cornerFaces[edgeCorners[2 * e + 1]!]!]!,
        face,
      );
    }
  }
  const sharpness: number[] = [];
  for (let v: number = 0; v < count; v++) {
    const eBegin: number = fanEdgeOffsets[v]!;
    const eEnd: number = fanEdgeOffsets[v + 1]!;
    const eLen: number = eEnd - eBegin;
    const cBegin: number = fanCornerOffsets[v]!;
    const cEnd: number = fanCornerOffsets[v + 1]!;
    const cLen: number = cEnd - cBegin;
    sharpness.length = eLen;
    for (let k: number = 0; k < eLen; ++k)
      sharpness[k] = edgeSharpness[fanEdgesAll[eBegin + k]!]!;
    const mask: IAutoMovieSubdivisionVertexMask = subdivisionVertexMask(
      sharpness,
      cLen,
    );
    const row: Map<number, number> = output[v]!;
    add(row, source[v]!, mask.vertex);
    for (let k: number = 0; k < eLen; ++k) {
      const e: number = fanEdgesAll[eBegin + k]!;
      const far: number = edgeVertices[2 * e]! + edgeVertices[2 * e + 1]! - v;
      add(row, source[far]!, mask.edges[k]!);
    }
    for (let k: number = 0; k < cLen; ++k) {
      const c: number = fanCornersAll[cBegin + k]!;
      add(row, output[faceBase + cornerFaces[c]!]!, mask.faces[k]!);
    }
  }
  return output;
}
