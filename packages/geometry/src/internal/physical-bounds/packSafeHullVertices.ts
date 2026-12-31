import type { IAutoMovieVector3 } from "@automovie/interface";

/** Snapshot the active vertices for a bounds reader, using the existing safe rotation range. */
export function packSafeHullVertices(vertices: readonly IAutoMovieVector3[]): Float64Array | undefined {
  const coords: Float64Array = new Float64Array(vertices.length * 3);
  for (let i: number = 0, o: number = 0; i < vertices.length; ++i, o += 3) {
    const { x, y, z } = vertices[i]!;
    if (Math.abs(x) >= 1e150 || Math.abs(y) >= 1e150 || Math.abs(z) >= 1e150) return undefined;
    coords[o] = x;
    coords[o + 1] = y;
    coords[o + 2] = z;
  }
  return coords;
}
