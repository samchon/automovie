import type { IAutoMovieSubdivisionTopology } from "@automovie/interface";

import type { ISubdivisionRowWriter } from "../subdivision-fitting/ISubdivisionRowWriter";
import type { ISubdivisionStencilRows } from "../subdivision-fitting/ISubdivisionStencilRows";
import { prepareSubdivisionRowWriter } from "../subdivision-fitting/prepareSubdivisionRowWriter";
import { refineSubdivisionStencils } from "../subdivision-fitting/refineSubdivisionStencils";
import { decaySubdivisionSharpness } from "../subdivision-refinement/decaySubdivisionSharpness";
import { prepareSubdivisionRingPositionWeights } from "../subdivision-ring/prepareSubdivisionRingPositionWeights";

/**
 * Catmull-Clark limit position rows over a quad topology's own vertex order.
 *
 * Smooth and boundary vertices apply the Halstead-Kass-DeRose / cubic B-spline
 * masks straight from `topology.fanEdges`, `topology.fanCorners` and quad
 * diagonals. Interior crease-adjacent vertices compose one refinement step with
 * `prepareSubdivisionRingPositionWeights`, including the decay of a semi-sharp
 * crease.
 */
export function limitSubdivisionTopologyRows(
  topology: IAutoMovieSubdivisionTopology,
  source: ISubdivisionStencilRows,
): ISubdivisionStencilRows {
  const {
    vertexCount, faceOffsets, faceVertices, edgeVertices, edgeCorners, edgeSharpness,
    cornerFaces, fanEdgeOffsets, fanEdges, fanCornerOffsets, fanCorners,
  }: typeof topology = topology;
  const faceBase: number = vertexCount + edgeSharpness.length;

  const creased: Set<number> = new Set<number>();
  for (let e: number = 0; e < edgeSharpness.length; ++e)
    if (edgeCorners[2 * e + 1] !== -1 && edgeSharpness[e]! > 0)
      creased.add(edgeVertices[2 * e]!).add(edgeVertices[2 * e + 1]!);
  const next: ISubdivisionStencilRows | null = creased.size > 0
    ? refineSubdivisionStencils(topology, source)
    : null;
  const rings: Map<string, number[]> = new Map<string, number[]>();

  const out: ISubdivisionRowWriter = prepareSubdivisionRowWriter(
    vertexCount, source.columnCount, source.indices.length * 2,
  );
  for (let v: number = 0; v < vertexCount; ++v) {
    const edges: readonly number[] =
      fanEdges.slice(fanEdgeOffsets[v]!, fanEdgeOffsets[v + 1]!);
    const corners: readonly number[] =
      fanCorners.slice(fanCornerOffsets[v]!, fanCornerOffsets[v + 1]!);
    const n: number = corners.length;
    const far = (e: number): number =>
      edgeVertices[2 * e]! + edgeVertices[2 * e + 1]! - v;
    if (next !== null && creased.has(v)) {
      const sharpness: number[] =
        edges.map((e) => decaySubdivisionSharpness(edgeSharpness[e]!));
      const key: string = `${n}:${sharpness.join(",")}`;
      const ring: number[] =
        rings.get(key) ?? prepareSubdivisionRingPositionWeights(sharpness, n);
      rings.set(key, ring);
      out.add(next, v, ring[0]!);
      for (const [i, e] of edges.entries())
        out.add(next, vertexCount + e, ring[1 + i]!);
      for (const [i, corner] of corners.entries())
        out.add(next, faceBase + cornerFaces[corner]!, ring[1 + edges.length + i]!);
    } else if (edges.length === n + 1) {
      // On an open boundary the fan begins and ends with the two boundary edges.
      out.add(source, far(edges[0]!), 1 / 6);
      out.add(source, v, 4 / 6);
      out.add(source, far(edges[n]!), 1 / 6);
    } else {
      // Interior smooth quad vertex: (n^2 V + 4 sum(E) + sum(D)) / (n(n+5)).
      const scale: number = 1 / (n * (n + 5));
      out.add(source, v, n * n * scale);
      for (const e of edges) out.add(source, far(e), 4 * scale);
      for (const corner of corners) {
        const f: number = cornerFaces[corner]!;
        const start: number = faceOffsets[f]!;
        if (faceOffsets[f + 1]! - start !== 4)
          throw new Error(`fit face ${f} is not a quad`);
        out.add(source, faceVertices[start + ((corner - start + 2) & 3)]!, scale);
      }
    }
    out.end();
  }
  return out.rows();
}
