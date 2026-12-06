import type { IAutoMovieRefineSubdivisionUvs, IAutoMovieSubdivisionTopology, IAutoMovieSubdivisionVertexMask } from "@automovie/interface";
import { subdivisionEdgeSmoothness } from "./subdivisionEdgeSmoothness";

export function refineSubdivisionUvs(
  topology: IAutoMovieSubdivisionTopology,
  uvs: readonly number[],
  cornerUvs: readonly number[],
  masks: readonly IAutoMovieSubdivisionVertexMask[],
): IAutoMovieRefineSubdivisionUvs.IResult {
  const faceOffsets: number[] = topology.faceOffsets;
  const faceCount: number = faceOffsets.length - 1;
  const edgeCount: number = topology.edgeSharpness.length;
  const uvCount: number = uvs.length / 2;
  function next(c: number): number {
    return c + 1 < faceOffsets[topology.cornerFaces[c]! + 1]!
      ? c + 1
      : faceOffsets[topology.cornerFaces[c]!]!;
  }
  function previous(c: number): number {
    return c > faceOffsets[topology.cornerFaces[c]!]!
      ? c - 1
      : faceOffsets[topology.cornerFaces[c]! + 1]! - 1;
  }

  const continuous: boolean[] = new Array<boolean>(edgeCount);
  for (let e: number = 0; e < edgeCount; ++e) {
    const first: number = topology.edgeCorners[e * 2]!;
    const second: number = topology.edgeCorners[e * 2 + 1]!;
    continuous[e] =
      second !== -1 &&
      cornerUvs[first] === cornerUvs[next(second)] &&
      cornerUvs[next(first)] === cornerUvs[second];
  }

  const edgeUvs: number[] = new Array<number>(topology.cornerEdges.length);
  let edgeBase: number = uvCount;
  for (let e: number = 0; e < edgeCount; ++e) {
    const first: number = topology.edgeCorners[e * 2]!;
    const second: number = topology.edgeCorners[e * 2 + 1]!;
    edgeUvs[first] = edgeBase++;
    if (second !== -1)
      edgeUvs[second] = continuous[e] ? edgeUvs[first]! : edgeBase++;
  }
  const faceBase: number = edgeBase;
  const out: number[] = new Array<number>(2 * (faceBase + faceCount)).fill(0);

  for (let f: number = 0; f < faceCount; ++f) {
    const weight: number = 1 / (faceOffsets[f + 1]! - faceOffsets[f]!);
    for (let c: number = faceOffsets[f]!; c < faceOffsets[f + 1]!; ++c)
      for (let axis: number = 0; axis < 2; ++axis)
        out[(faceBase + f) * 2 + axis]! +=
          weight * uvs[cornerUvs[c]! * 2 + axis]!;
  }

  for (let e: number = 0; e < edgeCount; ++e) {
    const first: number = topology.edgeCorners[e * 2]!;
    const second: number = topology.edgeCorners[e * 2 + 1]!;
    const smooth: number = continuous[e]
      ? subdivisionEdgeSmoothness(topology.edgeSharpness[e]!)
      : 0;
    const crease: number = 1 - smooth;
    for (const side of second === -1 || continuous[e]
      ? [first]
      : [first, second]) {
      const from: number = cornerUvs[side]! * 2;
      const to: number = cornerUvs[next(side)]! * 2;
      const output: number = edgeUvs[side]! * 2;
      for (let axis: number = 0; axis < 2; ++axis) {
        const ends: number = uvs[from + axis]! + uvs[to + axis]!;
        const faces: number =
          smooth === 0
            ? 0
            : out[(faceBase + topology.cornerFaces[first]!) * 2 + axis]! +
              out[(faceBase + topology.cornerFaces[second]!) * 2 + axis]!;
        out[output + axis] =
          smooth * ((ends + faces) / 4) + crease * (ends / 2);
      }
    }
  }

  const pinned: boolean[] = new Array<boolean>(topology.vertexCount).fill(
    false,
  );
  for (let v: number = 0; v < topology.vertexCount; ++v)
    for (
      let at: number = topology.fanEdgeOffsets[v]!;
      at < topology.fanEdgeOffsets[v + 1]!;
      ++at
    )
      if (continuous[topology.fanEdges[at]!] === false) pinned[v] = true;
  const done: boolean[] = new Array<boolean>(uvCount).fill(false);
  for (let c: number = 0; c < topology.cornerEdges.length; ++c) {
    const value: number = cornerUvs[c]!;
    if (done[value]) continue;
    done[value] = true;
    const v: number = topology.faceVertices[c]!;
    if (pinned[v]) {
      out[value * 2] = uvs[value * 2]!;
      out[value * 2 + 1] = uvs[value * 2 + 1]!;
      continue;
    }
    const mask: IAutoMovieSubdivisionVertexMask = masks[v]!;
    const fanStart: number = topology.fanCornerOffsets[v]!;
    for (let axis: number = 0; axis < 2; ++axis) {
      let sum: number = mask.vertex * uvs[value * 2 + axis]!;
      for (let i: number = 0; i < mask.faces.length; ++i) {
        const corner: number = topology.fanCorners[fanStart + i]!;
        sum +=
          mask.edges[i]! * uvs[cornerUvs[next(corner)]! * 2 + axis]! +
          mask.faces[i]! *
            out[(faceBase + topology.cornerFaces[corner]!) * 2 + axis]!;
      }
      out[value * 2 + axis] = sum;
    }
  }

  const children: number[] = new Array<number>(
    topology.cornerEdges.length * 4,
  );
  for (let c: number = 0; c < topology.cornerEdges.length; ++c) {
    children[c * 4] = cornerUvs[c]!;
    children[c * 4 + 1] = edgeUvs[c]!;
    children[c * 4 + 2] = faceBase + topology.cornerFaces[c]!;
    children[c * 4 + 3] = edgeUvs[previous(c)]!;
  }
  return { uvs: out, cornerUvs: children };
}
