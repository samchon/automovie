import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
/**
 * Scan a join's host rail, as an ordered chart polygon, for a strict proper
 * crossing between two of its nonadjacent edges.
 * Parameter points: The rail's chart points in traversal order.
 * Parameter closed: Whether the polygon's closing edge is included; a rail that
 * winds round the chart's period omits it.
 * Parameter same: Whether two edges are read in one chart; absent, all are.
 * Returns: The first crossing's two edges, or null; collinear overlap and
 * touching edges do not count as crossings.
 */
export function solidJoinCrossing(
  points: readonly [number, number][],
  closed: boolean,
  same: (i: number, j: number) => boolean = (): boolean => true,
): [number, number] | null {
  const n: number = points.length;
  const edges: number = closed ? n : n - 1;
  for (let i: number = 0; i < edges; i++) {
    const a: [number, number] = points[i]!;
    const b: [number, number] = points[(i + 1) % n]!;
    const left: number = Math.min(a[0], b[0]);
    const right: number = Math.max(a[0], b[0]);
    const bottom: number = Math.min(a[1], b[1]);
    const top: number = Math.max(a[1], b[1]);
    for (let j: number = i + 2; j < edges; j++) {
      if (closed && i === 0 && j === n - 1) continue;
      const c: [number, number] = points[j]!;
      const d: [number, number] = points[(j + 1) % n]!;
      // Reject disjoint chart bounds before resolving the faces. Retain
      // equality for vertical or horizontal edges.
      if (
        (c[0] < left && d[0] < left) ||
        (c[0] > right && d[0] > right) ||
        (c[1] < bottom && d[1] < bottom) ||
        (c[1] > top && d[1] > top) ||
        !same(i, j)
      )
        continue;
      if (
        AutoMovieGeometryMath.orient2d(a, b, c) *
          AutoMovieGeometryMath.orient2d(a, b, d) <
          0 &&
        AutoMovieGeometryMath.orient2d(c, d, a) *
          AutoMovieGeometryMath.orient2d(c, d, b) <
          0
      )
        return [i, j];
    }
  }
  return null;
}
