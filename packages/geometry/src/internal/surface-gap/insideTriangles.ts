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
  { nodes, corners }: ISurfaceGapBody,
  x: number,
  y: number,
  z: number,
): boolean {
  let inside: boolean = false;
  descend(0);
  return inside;

  function descend(node: number): void {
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
    )
      return;
    const count: number = nodes[from + 7]!;
    if (count === 0) {
      descend(node + 1);
      descend(nodes[from + 6]!);
      return;
    }
    const first: number = 9 * nodes[from + 6]!;
    for (let at: number = first; at < first + 9 * count; at += 9)
      if (
        passes(at, at + 3) !== (passes(at + 3, at + 6) !==
        passes(at + 6, at)) &&
        beyond(at)
      )
        inside = !inside;
  }

  /** Whether an edge passes above the point, seen along the ray. */
  function passes(from: number, to: number): boolean {
    if (corners[from + 1]! <= y === corners[to + 1]! <= y) return false;
    const [low, high]: readonly [number, number] = corners[from + 1]! <= y
      ? [from, to]
      : [to, from];
    const share: number = (y -
      corners[low +
      1]!) /
      (corners[high +
      1]! -
      corners[low +
      1]!);
    return corners[low +
      2]! + share * (corners[high +
      2]! -
      corners[low +
      2]!) >
      z;
  }

  /** Whether the plane of a triangle lies before the point along the ray. */
  function beyond(at: number): boolean {
    const bx: number = corners[at +
      3]! -
      corners[at]!, by: number = corners[at +
      4]! -
      corners[at +
      1]!, bz: number = corners[at +
      5]! -
      corners[at +
      2]!;
    const cx: number = corners[at +
      6]! -
      corners[at]!, cy: number = corners[at +
      7]! -
      corners[at +
      1]!, cz: number = corners[at +
      8]! -
      corners[at +
      2]!;
    const nx: number = by * cz -
      bz * cy, ny: number = bz * cx -
      bx * cz, nz: number = bx * cy -
      by * cx;
    return (nx * (corners[at]! -
      x) +
      ny * (corners[at +
      1]! -
      y) +
      nz * (corners[at +
      2]! -
      z)) * nx >
      0;
  }
}
