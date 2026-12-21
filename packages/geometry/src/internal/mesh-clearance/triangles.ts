import type { IAutoMovieMesh } from "@automovie/interface";

import { triangleIndicesOf } from "../mesh-topology/triangleIndicesOf";
import type { IProjectedClearanceTriangle } from "./IProjectedClearanceTriangle";

/*
 * Admit a mesh and project each of its triangles.
 */
export function triangles(
  mesh: IAutoMovieMesh,
  axes: readonly number[],
): IProjectedClearanceTriangle[] {
  const indices: number[] = triangleIndicesOf(
    mesh,
    "Mesh clearance (complete triangle buffers)",
  );
  const positions: number[] = mesh.positions;
  const ax0: number = axes[0]!;
  const ax1: number = axes[1]!;
  const ax2: number = axes[2]!;
  const triCount: number = indices.length / 3;
  const result: IProjectedClearanceTriangle[] = new Array<IProjectedClearanceTriangle>(
    triCount,
  );
  for (let t: number = 0, i: number = 0; t < triCount; ++t, i += 3) {
    const v0: number = indices[i]!;
    const v1: number = indices[i + 1]!;
    const v2: number = indices[i + 2]!;
    const o0: number = 3 * v0;
    const o1: number = 3 * v1;
    const o2: number = 3 * v2;
    const a0: number = positions[o0 + ax0]!;
    const a1: number = positions[o0 + ax1]!;
    const a2: number = positions[o0 + ax2]!;
    const b0: number = positions[o1 + ax0]!;
    const b1: number = positions[o1 + ax1]!;
    const b2: number = positions[o1 + ax2]!;
    const c0: number = positions[o2 + ax0]!;
    const c1: number = positions[o2 + ax1]!;
    const c2: number = positions[o2 + ax2]!;
    const area: number = (b0 - a0) * (c1 - a1) - (b1 - a1) * (c0 - a0);
    if (area === Infinity || area === -Infinity)
      throw new Error("Mesh clearance projected area must remain finite.");
    const minX: number = a0 < b0 ? (a0 < c0 ? a0 : c0) : b0 < c0 ? b0 : c0;
    const minY: number = a1 < b1 ? (a1 < c1 ? a1 : c1) : b1 < c1 ? b1 : c1;
    const maxX: number = a0 > b0 ? (a0 > c0 ? a0 : c0) : b0 > c0 ? b0 : c0;
    const maxY: number = a1 > b1 ? (a1 > c1 ? a1 : c1) : b1 > c1 ? b1 : c1;
    result[t] = {
      points: [
        [a0, a1, a2],
        [b0, b1, b2],
        [c0, c1, c2],
      ],
      vertices: [v0, v1, v2],
      ordinal: t,
      area,
      bounds: [minX, minY, maxX, maxY],
    };
  }
  return result;
}
