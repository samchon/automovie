import { finiteBinary64Grid } from "../binary64/finiteBinary64Grid";
import { crossesTriangle } from "../triangle-geometry/crossesTriangle";
import type { ISurfaceGapBody } from "./ISurfaceGapBody";

/**
 * Whether a point lies in the volume that triangles in the same frame bound.
 *
 * It counts the triangles that a ray along `+x` passes. Seen along the ray, a triangle holds the
 * point when an odd number of its edges pass above it, and an edge counts at its lower end and not at
 * its upper one. Two triangles read their common edge from the same two corners, so a ray through an
 * edge or a corner is counted right.
 */
export function insideTriangles(
  { nodes, skips, corners }: ISurfaceGapBody,
  x: number,
  y: number,
  z: number,
  seed?: readonly bigint[],
): boolean {
  let inside: boolean = false;
  for (let node: number = 0; node < nodes.length / 8;) {
    const from: number = 8 * node;
    if (
      nodes[from +
      3]! < x ||
      nodes[from +
      1]! > y ||
      nodes[from +
      4]! < y ||
      nodes[from +
      2]! > z ||
      nodes[from +
      5]! < z
    ) {
      node = skips[node]!;
      continue;
    }
    const first: number = 9 * nodes[from + 6]!, end: number = first + 9 * nodes[from + 7]!;
    for (let at: number = first; at < end; at += 9)
      if (seed ? crossesPlaced(corners, at, seed) : crossesTriangle(corners, at, x, y, z)) inside = !inside;
    ++node;
  }
  return inside;
}

/** The same half-open ray test with the unrounded rational seed at zero. */
function crossesPlaced(corners: Float64Array, at: number, seed: readonly bigint[]): boolean {
  const g = finiteBinary64Grid([1, ...corners.subarray(at, at + 9)]);
  for (let i = 0; i < 9; ++i) g[i + 1] = g[i + 1]! * seed[3]! - seed[i % 3]! * g[0]!;
  const ab = edge(1, 4), bc = edge(4, 7), ca = edge(7, 1);
  if (above(1, 4, ab) === (above(4, 7, bc) !== above(7, 1, ca))) return false;
  const facing = ab + bc + ca;
  const side = g[1]! * bc + g[4]! * ca + g[7]! * ab;
  return facing > 0n ? side > 0n : facing < 0n && side < 0n;

  function edge(i: number, j: number): bigint {
    return g[i + 1]! * g[j + 2]! - g[i + 2]! * g[j + 1]!;
  }
  function above(i: number, j: number, area: bigint): boolean {
    const low = g[i + 1]! <= 0n;
    return low !== (g[j + 1]! <= 0n) && (low ? area < 0n : area > 0n);
  }
}
