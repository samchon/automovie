import type { IPatchEdge } from "./IPatchEdge";
import type { IPatchMesh } from "./IPatchMesh";
import type { IPatchRim } from "./IPatchRim";
import { patchNormals } from "./patchNormals";
import { readPatchEdges } from "./readPatchEdges";
import { hypotBinary64 } from "../binary64/binary64Operations";

/**
 * Edge length wanted at every vertex of a patch.
 *
 * An equilateral triangle of side `s` on a surface of curvature `k` stands
 * `k s^2 / 6` from it at its centre, so `s = sqrt(6 deviation / k)`, the
 * curvature read as the turn of the normals along the edges. On the rim the
 * length is that of the rim's own segments, which no refinement divides, and
 * away from it the length grows or shrinks slowly to the wanted one, so
 * triangles stay near to equilateral.
 *
 * @param fine Share of the length that the curvature asks for.
 */
export function sizePatchEdges(
  mesh: IPatchMesh,
  rim: IPatchRim,
  deviation: number,
  longest: number,
  fine: number,
): Float64Array {
  const { positions, fixed } = mesh;
  const count: number = positions.length / 3;
  const normals: Float64Array = patchNormals(positions, mesh.triangles);
  for (let v: number = 0; v < fixed; ++v)
    if (rim.order[v]! > 0)
      for (let d: number = 0; d < 3; ++d)
        normals[3 * v + d] = rim.normals[3 * v + d]!;
  const gap = (from: ArrayLike<number>, a: number, b: number): number =>
    hypotBinary64(
      from[3 * a]! - from[3 * b]!,
      from[3 * a + 1]! - from[3 * b + 1]!,
      from[3 * a + 2]! - from[3 * b + 2]!,
    );
  const edges: IPatchEdge[] = [
    ...readPatchEdges(mesh.triangles, count)!.values(),
  ];
  const curvature: Float64Array = new Float64Array(count);
  for (const { a, b } of edges) {
    const length: number = gap(positions, a, b);
    if (length === 0) continue;
    const turn: number = gap(normals, a, b) / length;
    curvature[a] = Math.max(curvature[a]!, turn);
    curvature[b] = Math.max(curvature[b]!, turn);
  }
  const sizes: Float64Array = Float64Array.from(
    curvature,
    (k) => fine * Math.min(longest, Math.sqrt((6 * deviation) / k)),
  );
  for (let v: number = 0; v < fixed; ++v) sizes[v] = 0;
  for (let v: number = 0; v < fixed; ++v) {
    const w: number = rim.next[v]!;
    const length: number = gap(positions, v, w);
    sizes[v]! += length / 2;
    sizes[w]! += length / 2;
  }
  // First no vertex exceeds its neighbour by more than the growth allows, then
  // none falls short of the rim by more.
  for (const sign of [1, -1])
    for (let changed: boolean = true; changed; ) {
      changed = false;
      for (const { a, b } of edges) {
        const step: number = GROWTH * gap(positions, a, b);
        for (const [v, w] of [
          [a, b],
          [b, a],
        ] as const) {
          const limit: number = sizes[w]! + sign * step;
          if (v >= fixed && sign * sizes[v]! > sign * limit) {
            sizes[v] = limit;
            changed = true;
          }
        }
      }
    }
  return sizes;
}

/** Change of the wanted edge length for each unit of distance. */
const GROWTH: number = 0.5;
