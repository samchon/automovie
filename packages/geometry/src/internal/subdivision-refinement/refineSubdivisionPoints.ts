import type {
  IAutoMovieRefineSubdivisionPoints,
  IAutoMovieSubdivisionTopology,
  IAutoMovieSubdivisionVertexMask,
} from "@automovie/interface";

import { overflowed } from "./overflowed";
import { subdivisionEdgeSmoothness } from "./subdivisionEdgeSmoothness";
import { subdivisionVertexMask } from "./subdivisionVertexMask";

export function refineSubdivisionPoints(
  topology: IAutoMovieSubdivisionTopology,
  positions: readonly number[],
): IAutoMovieRefineSubdivisionPoints.IResult {
  const vertexCount: number = topology.vertexCount;
  const edgeCount: number = topology.edgeSharpness.length;
  const faceCount: number = topology.faceOffsets.length - 1;
  const faceBase: number = vertexCount + edgeCount;
  const points: number[] = new Array<number>(3 * (faceBase + faceCount)).fill(
    0,
  );

  const faceOffsets: number[] = topology.faceOffsets;
  const faceVertices: number[] = topology.faceVertices;
  const edgeVertices: number[] = topology.edgeVertices;
  const edgeCorners: number[] = topology.edgeCorners;
  const edgeSharpness: number[] = topology.edgeSharpness;
  const cornerFaces: number[] = topology.cornerFaces;
  const fanEdgeOffsets: number[] = topology.fanEdgeOffsets;
  const fanEdges: number[] = topology.fanEdges;
  const fanCornerOffsets: number[] = topology.fanCornerOffsets;
  const fanCorners: number[] = topology.fanCorners;

  for (let f: number = 0; f < faceCount; ++f) {
    const start: number = faceOffsets[f]!;
    const end: number = faceOffsets[f + 1]!;
    const weight: number = 1 / (end - start);
    let sx: number = 0;
    let sy: number = 0;
    let sz: number = 0;
    for (let c: number = start; c < end; ++c) {
      const at: number = faceVertices[c]! * 3;
      sx += weight * positions[at]!;
      sy += weight * positions[at + 1]!;
      sz += weight * positions[at + 2]!;
    }
    overflowed(sx);
    overflowed(sy);
    overflowed(sz);
    const out: number = (faceBase + f) * 3;
    points[out] = sx;
    points[out + 1] = sy;
    points[out + 2] = sz;
  }

  for (let e: number = 0; e < edgeCount; ++e) {
    const a: number = edgeVertices[e * 2]! * 3;
    const b: number = edgeVertices[e * 2 + 1]! * 3;
    const smooth: number = subdivisionEdgeSmoothness(edgeSharpness[e]!);
    const crease: number = 1 - smooth;
    const left: number = (faceBase + cornerFaces[edgeCorners[e * 2]!]!) * 3;
    const right: number =
      smooth === 0
        ? left
        : (faceBase + cornerFaces[edgeCorners[e * 2 + 1]!]!) * 3;
    const ex: number = positions[a]! + positions[b]!;
    const ey: number = positions[a + 1]! + positions[b + 1]!;
    const ez: number = positions[a + 2]! + positions[b + 2]!;
    overflowed(ex);
    overflowed(ey);
    overflowed(ez);
    const out: number = (vertexCount + e) * 3;
    points[out] =
      smooth * ((ex + points[left]! + points[right]!) / 4) + crease * (ex / 2);
    points[out + 1] =
      smooth * ((ey + points[left + 1]! + points[right + 1]!) / 4) +
      crease * (ey / 2);
    points[out + 2] =
      smooth * ((ez + points[left + 2]! + points[right + 2]!) / 4) +
      crease * (ez / 2);
  }

  const masks: IAutoMovieSubdivisionVertexMask[] =
    new Array<IAutoMovieSubdivisionVertexMask>(vertexCount);
  const sharpnessScratch: number[] = [];
  for (let v: number = 0; v < vertexCount; ++v) {
    const eStart: number = fanEdgeOffsets[v]!;
    const eEnd: number = fanEdgeOffsets[v + 1]!;
    const eCount: number = eEnd - eStart;
    const cStart: number = fanCornerOffsets[v]!;
    const cEnd: number = fanCornerOffsets[v + 1]!;
    const cCount: number = cEnd - cStart;
    sharpnessScratch.length = eCount;
    for (let i: number = 0; i < eCount; ++i)
      sharpnessScratch[i] = edgeSharpness[fanEdges[eStart + i]!]!;
    const mask: IAutoMovieSubdivisionVertexMask = subdivisionVertexMask(
      sharpnessScratch,
      cCount,
    );
    masks[v] = mask;
    const vAt: number = v * 3;
    let sx: number = mask.vertex * positions[vAt]!;
    let sy: number = mask.vertex * positions[vAt + 1]!;
    let sz: number = mask.vertex * positions[vAt + 2]!;
    const maskEdges: number[] = mask.edges;
    for (let i: number = 0; i < eCount; ++i) {
      const w: number = maskEdges[i]!;
      if (w === 0) continue;
      const e: number = fanEdges[eStart + i]!;
      const far: number = (edgeVertices[e *
        2]! + edgeVertices[e * 2 +
        1]! -
        v) *
        3;
      sx += w * positions[far]!;
      sy += w * positions[far + 1]!;
      sz += w * positions[far + 2]!;
    }
    const maskFaces: number[] = mask.faces;
    for (let i: number = 0; i < cCount; ++i) {
      const w: number = maskFaces[i]!;
      if (w === 0) continue;
      const fAt: number = (faceBase +
        cornerFaces[fanCorners[cStart +
        i]!]!) *
        3;
      sx += w * points[fAt]!;
      sy += w * points[fAt + 1]!;
      sz += w * points[fAt + 2]!;
    }
    overflowed(sx);
    overflowed(sy);
    overflowed(sz);
    points[vAt] = sx;
    points[vAt + 1] = sy;
    points[vAt + 2] = sz;
  }
  return { points, masks };
}
