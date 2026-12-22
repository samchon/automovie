import type {
  IAutoMovieSubdivisionTopology,
  IAutoMovieSubdivisionVertexMask,
} from "@automovie/interface";

import { buildSubdivisionTopology } from "../subdivision-refinement/buildSubdivisionTopology";
import { decaySubdivisionSharpness } from "../subdivision-refinement/decaySubdivisionSharpness";
import { refineSubdivisionUvs } from "../subdivision-refinement/refineSubdivisionUvs";
import { subdivisionVertexMask } from "../subdivision-refinement/subdivisionVertexMask";

/**
 * Advance Catmull-Clark topology, optional face-varying UVs, and optional
 * parent-face indices by one level without computing unused 3D vertex positions.
 */
export function refineSubdivisionTopologyStep(
  topology: IAutoMovieSubdivisionTopology,
  uvs: readonly number[] | null,
  cornerUvs: readonly number[] | null,
  parameterFaces: readonly number[] | null,
): {
  topology: IAutoMovieSubdivisionTopology;
  uvs: number[] | null;
  cornerUvs: number[] | null;
  parameterFaces: number[] | null;
} {
  const vertexCount: number = topology.vertexCount;
  const edgeCount: number = topology.edgeSharpness.length;
  const faceOffsets: number[] = topology.faceOffsets;
  const faceCount: number = faceOffsets.length - 1;
  const faceVertices: number[] = topology.faceVertices;
  const cornerEdges: number[] = topology.cornerEdges;
  const cornerCount: number = faceVertices.length;
  const faceBase: number = vertexCount + edgeCount;

  const childOffsets: number[] = new Array<number>(cornerCount + 1);
  const childVertices: number[] = new Array<number>(cornerCount * 4);
  const childParameterFaces: number[] | null =
    parameterFaces === null ? null : new Array<number>(cornerCount * 4);
  childOffsets[0] = 0;

  for (let f: number = 0; f < faceCount; ++f) {
    const start: number = faceOffsets[f]!;
    const size: number = faceOffsets[f + 1]! - start;
    const faceVertex: number = faceBase + f;
    for (let k: number = 0; k < size; ++k) {
      const c: number = start + k;
      const before: number = k > 0 ? c - 1 : start + size - 1;
      const base: number = c * 4;
      childOffsets[c + 1] = base + 4;
      childVertices[base] = faceVertices[c]!;
      childVertices[base + 1] = vertexCount + cornerEdges[c]!;
      childVertices[base + 2] = faceVertex;
      childVertices[base + 3] = vertexCount + cornerEdges[before]!;
      if (childParameterFaces !== null && parameterFaces !== null) {
        const pFace: number = parameterFaces[c]!;
        childParameterFaces[base] = pFace;
        childParameterFaces[base + 1] = pFace;
        childParameterFaces[base + 2] = pFace;
        childParameterFaces[base + 3] = pFace;
      }
    }
  }

  const inherited: Float64Array = new Float64Array(edgeCount);
  const edgeCorners: number[] = topology.edgeCorners;
  const edgeSharpness: number[] = topology.edgeSharpness;
  for (let edge: number = 0; edge < edgeCount; ++edge)
    inherited[edge] =
      edgeCorners[2 * edge + 1] === -1
        ? 10
        : decaySubdivisionSharpness(edgeSharpness[edge]!);

  const childTopology: IAutoMovieSubdivisionTopology = buildSubdivisionTopology(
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

  let nextUvs: number[] | null = null;
  let nextCornerUvs: number[] | null = null;
  if (uvs !== null && cornerUvs !== null) {
    const fanEdgeOffsets: number[] = topology.fanEdgeOffsets;
    const fanEdges: number[] = topology.fanEdges;
    const fanCornerOffsets: number[] = topology.fanCornerOffsets;
    const masks: IAutoMovieSubdivisionVertexMask[] =
      new Array<IAutoMovieSubdivisionVertexMask>(vertexCount);
    const sharpnessScratch: number[] = [];
    for (let v: number = 0; v < vertexCount; ++v) {
      const eStart: number = fanEdgeOffsets[v]!;
      const eEnd: number = fanEdgeOffsets[v + 1]!;
      const eCount: number = eEnd - eStart;
      sharpnessScratch.length = eCount;
      for (let i: number = 0; i < eCount; ++i)
        sharpnessScratch[i] = edgeSharpness[fanEdges[eStart + i]!]!;
      masks[v] = subdivisionVertexMask(
        sharpnessScratch,
        fanCornerOffsets[v + 1]! - fanCornerOffsets[v]!,
      );
    }
    const refinedUvs = refineSubdivisionUvs(topology, uvs, cornerUvs, masks);
    nextUvs = refinedUvs.uvs;
    nextCornerUvs = refinedUvs.cornerUvs;
  }

  return {
    topology: childTopology,
    uvs: nextUvs,
    cornerUvs: nextCornerUvs,
    parameterFaces: childParameterFaces,
  };
}
