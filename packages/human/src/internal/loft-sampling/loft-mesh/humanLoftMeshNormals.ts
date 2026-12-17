import type { IAutoMovieHumanLoftMesh } from "@automovie/interface";

/**
 * Area-weighted vertex normals of the emitted triangles.
 *
 * Each triangle adds its unnormalized cross product, whose length is twice
 * its area, to its three vertices. Rings shared at branch events are one
 * set of vertices, so the normals there average both sides of the join
 * instead of showing a shading seam.
 */
export function humanLoftMeshNormals(
  context: IAutoMovieHumanLoftMesh.IContext,
): number[] {
  const out: number[] = new Array<number>(context.positions.length).fill(0);
  const p: number[] = context.positions;

  for (let t: number = 0; t < context.indices.length; t += 3) {
    const a: number = 3 * context.indices[t]!;
    const b: number = 3 * context.indices[t + 1]!;
    const c: number = 3 * context.indices[t + 2]!;

    const ux: number = p[b]! - p[a]!;
    const uy: number = p[b + 1]! - p[a + 1]!;
    const uz: number = p[b + 2]! - p[a + 2]!;
    const vx: number = p[c]! - p[a]!;
    const vy: number = p[c + 1]! - p[a + 1]!;
    const vz: number = p[c + 2]! - p[a + 2]!;

    const nx: number = uy * vz - uz * vy;
    const ny: number = uz * vx - ux * vz;
    const nz: number = ux * vy - uy * vx;

    for (const v of [a, b, c]) {
      out[v]! += nx;
      out[v + 1]! += ny;
      out[v + 2]! += nz;
    }
  }

  // Normalize; an isolated vertex keeps a zero normal.
  for (let v: number = 0; v < out.length; v += 3) {
    const length: number = Math.hypot(out[v]!, out[v + 1]!, out[v + 2]!);
    if (length > 0) {
      out[v]! /= length;
      out[v + 1]! /= length;
      out[v + 2]! /= length;
    }
  }
  return out;
}
