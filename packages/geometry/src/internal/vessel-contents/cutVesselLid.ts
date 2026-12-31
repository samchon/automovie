import type { AutoMovieVector2Tuple } from "@automovie/interface";

import { orient2d } from "../binary64/orient2d";
import { triangulatePlanarGraph } from "../planar-triangulation/triangulatePlanarGraph";

/** Fan only when every directed boundary keeps the proposed centre on its inside. */
export function cutVesselLid(
  edges: readonly number[],
  nx: number,
  ny: number,
  nz: number,
): Float64Array {
  if (edges.length === 0) return new Float64Array(0);
  // Drop the dominant normal component and keep the upward winding.
  const axis: number = Math.abs(nx) >= Math.max(Math.abs(ny), Math.abs(nz))
    ? 0 : Math.abs(ny) >= Math.abs(nz) ? 1 : 2;
  const positive: boolean = (axis === 0 ? nx : axis === 1 ? ny : nz) > 0;
  const u: number = (axis + (positive ? 1 : 2)) % 3;
  const v: number = (axis + (positive ? 2 : 1)) % 3;
  const centre: number[] = [0, 0, 0];
  const count: number = edges.length / 3;
  for (let at: number = 0; at < edges.length; at += 3) {
    centre[0]! += edges[at]!;
    centre[1]! += edges[at + 1]!;
    centre[2]! += edges[at + 2]!;
  }
  for (let axis: number = 0; axis < 3; ++axis) centre[axis]! /= count;
  for (let at: number = 0; at < edges.length; at += 6)
    if (orient2d(
      edges[at + u]!, edges[at + v]!,
      edges[at + 3 + u]!, edges[at + 3 + v]!,
      centre[u]!, centre[v]!,
    ) <= 0) {
      // The same closed borders also cover disjoint rooms and holes. Keep
      // the original 3D cut points so the rim matches the clipped walls.
      const points: AutoMovieVector2Tuple[] = [];
      const borders: [number, number][] = [];
      for (let i: number = 0; i < count; ++i) {
        points.push([edges[3 * i + u]!, edges[3 * i + v]!]);
        if (i % 2 === 1) borders.push([i - 1, i]);
      }
      const { triangles } = triangulatePlanarGraph(points, borders);
      const lid: Float64Array = new Float64Array(9 * triangles.length);
      let write: number = 0;
      for (const triangle of triangles)
        for (const index of triangle) {
          lid[write++] = edges[3 * index]!;
          lid[write++] = edges[3 * index + 1]!;
          lid[write++] = edges[3 * index + 2]!;
        }
      return lid;
    }
  const lid: Float64Array = new Float64Array(9 * (count / 2));
  for (let at: number = 0, out: number = 0; at < edges.length; at += 6, out += 9) {
    lid[out] = centre[0]!;
    lid[out + 1] = centre[1]!;
    lid[out + 2] = centre[2]!;
    for (let i: number = 0; i < 6; ++i) lid[out + 3 + i] = edges[at + i]!;
  }
  return lid;
}
