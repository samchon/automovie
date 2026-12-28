import type {
  IAutoMovieMesh,
  IAutoMoviePhysicalHullFaces,
  IAutoMovieVector3,
} from "@automovie/interface";

import { buildConvexHull } from "../mesh-building/buildConvexHull";

/**
 * Cut the corners of a convex polyhedron without moving its six axial support planes.
 *
 * A corner is where three faces meet. Points along an edge, which cells leave there that
 * were joined into one, lie on two faces and are dropped before the cut.
 */
export function truncateHull(
  { vertices, faces, tolerance }: IAutoMoviePhysicalHullFaces.IHull,
  share: number,
): IAutoMovieMesh {
  const met: Map<IAutoMovieVector3, number> = new Map();
  for (const { loop } of faces)
    for (const vertex of loop) met.set(vertex, (met.get(vertex) ?? 0) + 1);
  const isCorner = (vertex: IAutoMovieVector3): boolean => met.get(vertex)! >=
    3;
  const corners: readonly IAutoMovieVector3[] = vertices.filter(isCorner);
  // Track best and runner-up across all six signed axes (-x, +x, -y, +y, -z, +z) in one pass.
  const best: number[] = [-Infinity, -Infinity, -Infinity, -Infinity, -Infinity, -Infinity];
  const second: number[] = [-Infinity, -Infinity, -Infinity, -Infinity, -Infinity, -Infinity];
  const winner: (IAutoMovieVector3 | undefined)[] = [
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
  ];
  for (let i: number = 0; i < corners.length; ++i) {
    const corner: IAutoMovieVector3 = corners[i]!;
    const cx: number = corner.x;
    const cy: number = corner.y;
    const cz: number = corner.z;
    const vals: readonly [number, number, number, number, number, number] = [
      -cx,
      cx,
      -cy,
      cy,
      -cz,
      cz,
    ];
    for (let k: number = 0; k < 6; ++k) {
      const v: number = vals[k]!;
      if (v > best[k]!) {
        second[k] = best[k]!;
        best[k] = v;
        winner[k] = corner;
      } else if (v > second[k]!) {
        second[k] = v;
      }
    }
  }
  const retained: Set<IAutoMovieVector3> = new Set();
  for (let k: number = 0; k < 6; ++k) {
    // An extreme edge keeps both cut points in its original support plane.
    if (winner[k] !== undefined && second[k]! < best[k]! - tolerance)
      retained.add(winner[k]!);
  }
  const points: IAutoMovieVector3[] = Array.from(retained);
  // Opposite signs can overflow the difference before interpolation.
  function at(x: number, y: number): number {
    return (x < 0) === (y < 0)
      ? x + share * (y - x)
      : (1 - share) * x + share * y;
  }
  // The two incident faces traverse an edge in opposite directions. Each
  // therefore contributes just the point adjacent to its own starting vertex.
  for (const face of faces) {
    const loop: readonly IAutoMovieVector3[] = face.loop.filter(isCorner);
    for (let i: number = 0; i < loop.length; ++i) {
      const a: IAutoMovieVector3 = loop[i]!;
      // A cut point on an uncut end would split a straight edge and could
      // produce a collinear triangle when the adjacent face is triangulated.
      if (retained.has(a)) continue;
      const b: IAutoMovieVector3 = loop[(i + 1) % loop.length]!;
      points.push({ x: at(a.x, b.x), y: at(a.y, b.y), z: at(a.z, b.z) });
    }
  }
  return buildConvexHull(points);
}
