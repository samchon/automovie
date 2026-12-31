import type { IAutoMovieVector3 } from "@automovie/interface";

/** Snapshot a hull's support points in their original tie order. */
export function packHullVertices(vertices: readonly IAutoMovieVector3[]): Float64Array {
  const packed = new Float64Array(vertices.length * 3);
  for (let i = 0, o = 0; i < vertices.length; ++i, o += 3) {
    const p = vertices[i]!;
    packed[o] = p.x;
    packed[o + 1] = p.y;
    packed[o + 2] = p.z;
  }
  return packed;
}
