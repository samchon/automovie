import type { IAutoMoviePhysicalHullFaces, IAutoMovieVector3 } from "@automovie/interface";

import { dot } from "../../vectors/vector3/dot";
import { combineHullSegmentSimplex } from "./hullSegment/combineHullSegmentSimplex";
import { createHullSegmentWorkspace } from "./hullSegment/createHullSegmentWorkspace";
import type { IHullSegmentSimplex } from "./hullSegment/IHullSegmentSimplex";
import type { IHullSegmentVertex } from "./hullSegment/IHullSegmentVertex";
import type { IHullSegmentWorkspace } from "./hullSegment/IHullSegmentWorkspace";
import { isolateHullSegmentVertex } from "./hullSegment/isolateHullSegmentVertex";
import { readHullSegmentEnclosingParameter } from "./hullSegment/readHullSegmentEnclosingParameter";
import { reduceHullSegmentSimplex } from "./hullSegment/reduceHullSegmentSimplex";
import { prepareDeepestHullSegment } from "./prepareDeepestHullSegment";

/**
 * Prepare the solver of a segment's point nearest a hull, or deepest in it.
 *
 * Apart, Gilbert–Johnson–Keerthi finds the nearest point of the Minkowski
 * difference exactly, using Ericson's region tests. Inside, the deepest point
 * minimizes the convex piecewise-linear greatest face distance along the upper
 * envelope. A grazing segment takes the iteration's parameter. Returns the
 * parameter in `[0, 1]` from `a` to `b`. A read throws when the hull spans no
 * volume.
 */
export function prepareSolveHullSegment(
  hull: IAutoMoviePhysicalHullFaces.IHull,
): (a: IAutoMovieVector3, b: IAutoMovieVector3) => number {
  if (!hull.faces.length)
    return () => {
    throw new Error("A hull must span a volume");
  };
  const vertices: readonly IAutoMovieVector3[] = hull.vertices;
  const centre: IAutoMovieVector3 = hull.centre;
  const limit: number = 2 * vertices.length + 1;
  const tolerance: number = hull.tolerance;
  const toleranceSquared: number = tolerance * tolerance;
  const deepest: ReturnType<typeof prepareDeepestHullSegment> =
    prepareDeepestHullSegment(hull.faces);
  return (a, b) => {
    const work: IHullSegmentWorkspace = createHullSegmentWorkspace();
    function support(d: IAutoMovieVector3, out: IHullSegmentVertex): void {
      let vertex: number = 0;
      let most: number = -Infinity;
      for (let i: number = 0; i < vertices.length; ++i) {
        const p: IAutoMovieVector3 = vertices[i]!;
        const along: number = p.x * d.x + p.y * d.y + p.z * d.z;
        if (along > most) {
          most = along;
          vertex = i;
        }
      }
      out.vertex = vertex;
      out.end = dot(d, a) <= dot(d, b) ? 0 : 1;
      const point: IAutoMovieVector3 = vertices[vertex]!;
      const end: IAutoMovieVector3 = out.end === 0 ? a : b;
      out.w.x = point.x - end.x;
      out.w.y = point.y - end.y;
      out.w.z = point.z - end.z;
    }
    const direction: IAutoMovieVector3 = work.direction;
    direction.x = a.x - centre.x;
    direction.y = a.y - centre.y;
    direction.z = a.z - centre.z;
    const first: IHullSegmentVertex = work.supports[0]!;
    support(direction, first);
    let simplex: IHullSegmentSimplex = work.first;
    let reduced: IHullSegmentSimplex = work.second;
    isolateHullSegmentVertex(simplex, first);
    let used: number = 1;
    let v: IAutoMovieVector3 = first.w;
    let parameter: number = first.end;
    for (let step: number = 0; step < limit; step++) {
      const vv: number = dot(v, v);
      if (vv <= toleranceSquared) return deepest(a, b) ?? parameter;
      // Keep active support records intact while adding the fourth possible one.
      let free: number = 0;
      while ((used & (1 << free)) !== 0) ++free;
      const next: IHullSegmentVertex = work.supports[free]!;
      direction.x = -v.x;
      direction.y = -v.y;
      direction.z = -v.z;
      support(direction, next);
      // The difference lies where v.x >= v.w, so |v| - v.w/|v| bounds the gap.
      if (vv - dot(v, next.w) <= tolerance * Math.sqrt(vv)) break;
      let duplicate: boolean = false;
      for (let i: number = 0; i < simplex.size; ++i) {
        const prior: IHullSegmentVertex = simplex.vertices[i]!;
        if (prior.vertex === next.vertex && prior.end === next.end) {
          duplicate = true;
          break;
        }
      }
      if (duplicate) break;
      simplex.vertices[simplex.size++] = next;
      if (!reduceHullSegmentSimplex(simplex, reduced, work))
        return (
          deepest(a, b) ??
          readHullSegmentEnclosingParameter(simplex.vertices) ??
          parameter
        );
      const u: IAutoMovieVector3 = combineHullSegmentSimplex(reduced, work.ray);
      if (dot(u, u) >= vv) break;
      const previous: IHullSegmentSimplex = simplex;
      simplex = reduced;
      reduced = previous;
      v = u;
      used = 0;
      parameter = 0;
      for (let i: number = 0; i < simplex.size; ++i) {
        const point: IHullSegmentVertex = simplex.vertices[i]!;
        used |= 1 << point.slot;
        parameter += simplex.weights[i]! * point.end;
      }
    }
    return Math.min(1, Math.max(0, parameter));
  };
}
