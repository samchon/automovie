import type { IAutoMovieMesh, IAutoMovieVector3 } from "@automovie/interface";

import { overflowsBinary64 } from "../binary64/overflowsBinary64";
import { triangleIndicesOf } from "../mesh-topology/triangleIndicesOf";
import type { IProjectedClearanceTriangle } from "./IProjectedClearanceTriangle";

/*
 * Admit a mesh and project each of its triangles.
 */
export function triangles(
  mesh: IAutoMovieMesh,
  axes: readonly [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3],
): IProjectedClearanceTriangle[] {
  const indices: ArrayLike<number> = triangleIndicesOf(
    mesh,
    "Mesh clearance (complete triangle buffers)",
  );
  const positions: ArrayLike<number> = mesh.positions;
  const [u, v, depth] = axes;
  function along(axis: IAutoMovieVector3, offset: number): number {
    const p0: number = axis.x * positions[offset]!;
    const p1: number = axis.y * positions[offset + 1]!;
    const p2: number = axis.z * positions[offset + 2]!;
    const sum01: number = p0 + p1;
    const total: number = sum01 + p2;
    // Check each partial sum before opposite infinities can cancel to NaN.
    if (
      overflowsBinary64(p0) ||
      overflowsBinary64(p1) ||
      overflowsBinary64(p2) ||
      overflowsBinary64(sum01) ||
      overflowsBinary64(total)
    )
      throw new Error("Mesh clearance projected area must remain finite.");
    return total;
  }
  const triCount: number = indices.length / 3;
  const result: IProjectedClearanceTriangle[] = new Array<IProjectedClearanceTriangle>(
    triCount,
  );
  const indexed: boolean = mesh.indices !== null;
  const vertexCount: number = positions.length / 3;
  const projected: Float64Array | null = indexed
    ? new Float64Array(3 * vertexCount)
    : null;
  const seen: Uint8Array | null = indexed ? new Uint8Array(vertexCount) : null;

  function projectVertex(vIdx: number): void {
    if (seen![vIdx] === 1) return;
    const o: number = 3 * vIdx;
    projected![o] = along(u, o);
    projected![o + 1] = along(v, o);
    projected![o + 2] = along(depth, o);
    seen![vIdx] = 1;
  }

  for (let t: number = 0, i: number = 0; t < triCount; ++t, i += 3) {
    const v0: number = indices[i]!;
    const v1: number = indices[i + 1]!;
    const v2: number = indices[i + 2]!;
    const o0: number = 3 * v0;
    const o1: number = 3 * v1;
    const o2: number = 3 * v2;
    let a0: number;
    let a1: number;
    let a2: number;
    let b0: number;
    let b1: number;
    let b2: number;
    let c0: number;
    let c1: number;
    let c2: number;
    if (projected !== null) {
      projectVertex(v0);
      projectVertex(v1);
      projectVertex(v2);
      a0 = projected[o0]!;
      a1 = projected[o0 + 1]!;
      a2 = projected[o0 + 2]!;
      b0 = projected[o1]!;
      b1 = projected[o1 + 1]!;
      b2 = projected[o1 + 2]!;
      c0 = projected[o2]!;
      c1 = projected[o2 + 1]!;
      c2 = projected[o2 + 2]!;
    } else {
      a0 = along(u, o0);
      a1 = along(v, o0);
      a2 = along(depth, o0);
      b0 = along(u, o1);
      b1 = along(v, o1);
      b2 = along(depth, o1);
      c0 = along(u, o2);
      c1 = along(v, o2);
      c2 = along(depth, o2);
    }
    const abx: number = b0 - a0;
    const aby: number = b1 - a1;
    const acx: number = c0 - a0;
    const acy: number = c1 - a1;
    const term1: number = abx * acy;
    const term2: number = aby * acx;
    const area: number = term1 - term2;
    // Check edge differences and cross-product terms before equal infinities cancel to NaN.
    if (
      overflowsBinary64(abx) ||
      overflowsBinary64(aby) ||
      overflowsBinary64(acx) ||
      overflowsBinary64(acy) ||
      overflowsBinary64(term1) ||
      overflowsBinary64(term2) ||
      overflowsBinary64(area)
    )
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
