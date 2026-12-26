import type {
  IAutoMovieMesh,
  IAutoMoviePhysicalHullFaces,
  IAutoMovieVector3,
} from "@automovie/interface";

import { buildConvexHull } from "../mesh-building/buildConvexHull";

/** Cut the corners of a convex polyhedron without moving its six axial support planes. */
export function truncateHull(hull: IAutoMoviePhysicalHullFaces.IHull, share: number): IAutoMovieMesh {
  if (share <= 0 || share >= 0.5)
    throw new RangeError("The fraction removed at each end must be positive and less than half an edge.");
  const retained: Set<IAutoMovieVector3> = new Set();
  for (const axis of ["x", "y", "z"] as const)
    for (const sign of [-1, 1]) {
      let best: number = -Infinity;
      let sole: IAutoMovieVector3 | undefined;
      for (const vertex of hull.vertices) {
        const value: number = sign * vertex[axis];
        if (value > best) {
          best = value;
          sole = vertex;
        } else if (value === best) sole = undefined;
      }
      // An extreme edge keeps both cut points in its original support plane.
      if (sole) retained.add(sole);
    }
  const points: IAutoMovieVector3[] = Array.from(retained);
  // Opposite signs can overflow the difference before interpolation.
  function at(x: number, y: number): number {
    return (x < 0) === (y < 0) ? x + share * (y - x) : (1 - share) * x + share * y;
  }
  // The two incident faces traverse an edge in opposite directions. Each
  // therefore contributes just the point adjacent to its own starting vertex.
  for (const { loop } of hull.faces)
    for (let i = 0; i < loop.length; ++i) {
      const a: IAutoMovieVector3 = loop[i]!;
      // A cut point on an uncut end would split a straight edge and could
      // produce a collinear triangle when the adjacent face is triangulated.
      if (retained.has(a)) continue;
      const b: IAutoMovieVector3 = loop[(i + 1) % loop.length]!;
      points.push({ x: at(a.x, b.x), y: at(a.y, b.y), z: at(a.z, b.z) });
    }
  return buildConvexHull(points);
}
