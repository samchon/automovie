import type { IAutoMovieSubdivisionTopology } from "@automovie/interface";

import { buildSubdivisionTopology } from "./buildSubdivisionTopology";
import { decaySubdivisionSharpness } from "./decaySubdivisionSharpness";

/**
 * Advance a Catmull-Clark topology by one level.
 *
 * The child numbers the old vertices first, then a vertex for each edge and one for
 * each face. Corner `c` of the parent becomes face `c`, which starts at that corner.
 */
export function refineSubdivisionTopology(
  topology: IAutoMovieSubdivisionTopology,
): IAutoMovieSubdivisionTopology {
  const { vertexCount, faceOffsets, faceVertices, cornerEdges }: typeof topology =
    topology;
  const edgeCount: number = topology.edgeSharpness.length;
  const faceCount: number = faceOffsets.length - 1;
  const cornerCount: number = faceVertices.length;
  const faceBase: number = vertexCount + edgeCount;
  const childOffsets: number[] = new Array<number>(cornerCount + 1);
  const childVertices: number[] = new Array<number>(cornerCount * 4);
  childOffsets[0] = 0;
  for (let f: number = 0; f < faceCount; ++f) {
    const start: number = faceOffsets[f]!;
    const end: number = faceOffsets[f + 1]!;
    for (let c: number = start; c < end; ++c) {
      const base: number = c * 4;
      childOffsets[c + 1] = base + 4;
      childVertices[base] = faceVertices[c]!;
      childVertices[base + 1] = vertexCount + cornerEdges[c]!;
      childVertices[base + 2] = faceBase + f;
      childVertices[base + 3] =
        vertexCount + cornerEdges[c > start ? c - 1 : end - 1]!;
    }
  }
  const inherited: Float64Array = new Float64Array(edgeCount);
  for (let edge: number = 0; edge < edgeCount; ++edge)
    inherited[edge] =
      topology.edgeCorners[2 * edge + 1] === -1
        ? 10
        : decaySubdivisionSharpness(topology.edgeSharpness[edge]!);
  return buildSubdivisionTopology(
    faceBase + faceCount,
    childOffsets,
    childVertices,
    (a: number, b: number): number => {
      const corner: number = a < b ? a : b;
      const middle: number = a < b ? b : a;
      return corner < vertexCount && middle >= vertexCount && middle < faceBase
        ? inherited[middle - vertexCount]!
        : 0;
    },
  );
}
