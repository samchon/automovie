import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import { triangulateRegion } from "../planar-region/triangulateRegion";

/** Ear-clip a simple ring once for overlap tests. */
export function polygonInteriorTriangles(
  ring: readonly IAutoMoviePlanarPoint[],
): [number, number][][] | null {
  const region = triangulateRegion(ring, [], "overlap");
  if (!region.success) return null;
  const { points, triangles: indices } = region.value;
  const triangles: [number, number][][] = [];
  for (let at: number = 0; at < indices.length; at += 3)
    triangles.push(
      indices.slice(at, at + 3).map((index: number): [number, number] => [
        points[index]!.x,
        points[index]!.y,
      ]),
    );
  return triangles;
}
