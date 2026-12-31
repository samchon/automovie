import type { IAutoMovieMesh } from "@automovie/interface";

import { buildMeshQueryHierarchy } from "../mesh-query-hierarchy/buildMeshQueryHierarchy";
import { triangleIndicesOf } from "../mesh-topology/triangleIndicesOf";
import { midpoint } from "../scalar-arithmetic/scalarArithmetic/midpoint";
import type { IMeshGapSurface } from "./IMeshGapSurface";
import type { IMeshGapTriangle } from "./IMeshGapTriangle";

/**
 * Prepare a mesh's triangles once for gap measurement.
 *
 * Refuses a malformed index buffer and a mesh without triangles.
 */
export function prepareMeshGapSurface(
  mesh: IAutoMovieMesh,
  label: string,
): IMeshGapSurface {
  const indices: ArrayLike<number> = triangleIndicesOf(mesh, label);
  if (indices.length === 0)
    throw new Error(`${label} needs at least one triangle`);
  const positions: ArrayLike<number> = mesh.positions;
  const triCount: number = indices.length / 3;
  const allCorners: Float64Array = new Float64Array(9 * triCount);
  const triangles: IMeshGapTriangle[] = new Array<IMeshGapTriangle>(triCount);
  for (let t: number = 0; t < triCount; ++t) {
    const at: number = 3 * t;
    const off: number = 9 * t;
    const o0: number = indices[at]! * 3;
    const o1: number = indices[at + 1]! * 3;
    const o2: number = indices[at + 2]! * 3;
    const x0: number = positions[o0]!;
    const y0: number = positions[o0 + 1]!;
    const z0: number = positions[o0 + 2]!;
    const x1: number = positions[o1]!;
    const y1: number = positions[o1 + 1]!;
    const z1: number = positions[o1 + 2]!;
    const x2: number = positions[o2]!;
    const y2: number = positions[o2 + 1]!;
    const z2: number = positions[o2 + 2]!;
    allCorners[off] = x0;
    allCorners[off + 1] = y0;
    allCorners[off + 2] = z0;
    allCorners[off + 3] = x1;
    allCorners[off + 4] = y1;
    allCorners[off + 5] = z1;
    allCorners[off + 6] = x2;
    allCorners[off + 7] = y2;
    allCorners[off + 8] = z2;

    const lx: number = x0 < x1 ? (x0 < x2 ? x0 : x2) : x1 < x2 ? x1 : x2;
    const ly: number = y0 < y1 ? (y0 < y2 ? y0 : y2) : y1 < y2 ? y1 : y2;
    const lz: number = z0 < z1 ? (z0 < z2 ? z0 : z2) : z1 < z2 ? z1 : z2;
    const hx: number = x0 > x1 ? (x0 > x2 ? x0 : x2) : x1 > x2 ? x1 : x2;
    const hy: number = y0 > y1 ? (y0 > y2 ? y0 : y2) : y1 > y2 ? y1 : y2;
    const hz: number = z0 > z1 ? (z0 > z2 ? z0 : z2) : z1 > z2 ? z1 : z2;
    triangles[t] = {
      ordinal: t,
      corners: allCorners.subarray(off, off + 9),
      low: [lx, ly, lz],
      high: [hx, hy, hz],
      centre: [midpoint(lx, hx), midpoint(ly, hy), midpoint(lz, hz)],
    };
  }
  return { root: buildMeshQueryHierarchy(triangles) };
}
