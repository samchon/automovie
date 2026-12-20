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
    for (const [index, value] of input)
      row.set(index, (row.get(index) ?? 0) + value * weight);
  }
  for (let f: number = 0; f < topology.faceOffsets.length - 1; f++) {
    const begin: number = topology.faceOffsets[f]!;
    const end: number = topology.faceOffsets[f + 1]!;
    const weight: number = 1 / (end - begin);
    for (let c: number = begin; c < end; c++)
      add(
        output[faceBase + f]!,
        source[topology.faceVertices[c]!]!,
        weight,
      );
  }
  for (let e: number = 0; e < edges; e++) {
    const smooth: number = subdivisionEdgeSmoothness(
      topology.edgeSharpness[e]!,
    );
    const row: Map<number, number> = output[count + e]!;
    const endpoint: number = (2 - smooth) / 4;
    add(row, source[topology.edgeVertices[2 * e]!]!, endpoint);
    add(row, source[topology.edgeVertices[2 * e + 1]!]!, endpoint);
    if (smooth !== 0) {
      const face: number = smooth / 4;
      add(
        row,
        output[faceBase + topology.cornerFaces[topology.edgeCorners[2 * e]!]!]!,
        face,
      );
      add(
        row,
        output[
          faceBase + topology.cornerFaces[topology.edgeCorners[2 * e + 1]!]!
        ]!,
        face,
      );
    }
  }
  for (let v: number = 0; v < count; v++) {
    const fanEdges: number[] = topology.fanEdges.slice(
      topology.fanEdgeOffsets[v],
      topology.fanEdgeOffsets[v + 1],
    );
    const corners: number[] = topology.fanCorners.slice(
      topology.fanCornerOffsets[v],
      topology.fanCornerOffsets[v + 1],
    );
    const mask: IAutoMovieSubdivisionVertexMask = subdivisionVertexMask(
      fanEdges.map((e: number): number => topology.edgeSharpness[e]!),
      corners.length,
    );
    const row: Map<number, number> = output[v]!;
    add(row, source[v]!, mask.vertex);
    fanEdges.forEach((e: number, k: number): void => {
      const far: number =
        topology.edgeVertices[2 * e]! + topology.edgeVertices[2 * e + 1]! - v;
      add(row, source[far]!, mask.edges[k]!);
    });
    corners.forEach((c: number, k: number): void => {
      add(row, output[faceBase + topology.cornerFaces[c]!]!, mask.faces[k]!);
    });
  }
  return output;
}
