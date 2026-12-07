import type { IAutoMoviePhysicalHullFaces, IAutoMovieVector3 } from "@automovie/interface";

import { combineHullSegmentSimplex } from "./hullSegment/combineHullSegmentSimplex";
import { createHullSegmentWorkspace } from "./hullSegment/createHullSegmentWorkspace";
import type { IHullSegmentSimplex } from "./hullSegment/IHullSegmentSimplex";
import type { IHullSegmentVertex } from "./hullSegment/IHullSegmentVertex";
import type { IHullSegmentWorkspace } from "./hullSegment/IHullSegmentWorkspace";
import { isolateHullSegmentVertex } from "./hullSegment/isolateHullSegmentVertex";
import { readHullSegmentEnclosingParameter } from "./hullSegment/readHullSegmentEnclosingParameter";
import { reduceHullSegmentSimplex } from "./hullSegment/reduceHullSegmentSimplex";
import { prepareDeepestHullSegment } from "./prepareDeepestHullSegment";

// Synchronous leaf workspace shared across hull segment solves.
const SHARED_WORK: IHullSegmentWorkspace = createHullSegmentWorkspace();
const SHARED_SUPPORTS: readonly IHullSegmentVertex[] = SHARED_WORK.supports;
const SHARED_RAY: IAutoMovieVector3 = SHARED_WORK.ray;
const SHARED_FIRST: IHullSegmentSimplex = SHARED_WORK.first;
const SHARED_SECOND: IHullSegmentSimplex = SHARED_WORK.second;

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
  const vertexCount: number = vertices.length;
  let vertexCoords: Float64Array | undefined;
  const cx: number = hull.centre.x;
  const cy: number = hull.centre.y;
  const cz: number = hull.centre.z;
  const limit: number = 2 * vertexCount + 1;
  const tolerance: number = hull.tolerance;
  const toleranceSquared: number = tolerance * tolerance;
  const deepest: ReturnType<typeof prepareDeepestHullSegment> =
    prepareDeepestHullSegment(hull.faces);

  function readVertexCoords(): Float64Array {
    if (vertexCoords === undefined) {
      vertexCoords = new Float64Array(vertexCount * 3);
      for (let i: number = 0, o: number = 0; i < vertexCount; ++i, o += 3) {
        const p: IAutoMovieVector3 = vertices[i]!;
        vertexCoords[o] = p.x;
        vertexCoords[o + 1] = p.y;
        vertexCoords[o + 2] = p.z;
      }
    }
    return vertexCoords;
  }

  function support(
    coords: Float64Array,
    dx: number,
    dy: number,
    dz: number,
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
    out: IHullSegmentVertex,
  ): void {
    let vertex: number = 0;
    let most: number = -Infinity;
    for (let i: number = 0, o: number = 0; i < vertexCount; ++i, o += 3) {
      const along: number =
        coords[o]! * dx + coords[o + 1]! * dy + coords[o + 2]! * dz;
      if (along > most) {
        most = along;
        vertex = i;
      }
    }
    out.vertex = vertex;
    const endBit: 0 | 1 =
      dx * a.x + dy * a.y + dz * a.z <= dx * b.x + dy * b.y + dz * b.z
        ? 0
        : 1;
    out.end = endBit;
    const base: number = vertex * 3;
    const end: IAutoMovieVector3 = endBit === 0 ? a : b;
    out.w.x = coords[base]! - end.x;
    out.w.y = coords[base + 1]! - end.y;
    out.w.z = coords[base + 2]! - end.z;
  }

  return (a: IAutoMovieVector3, b: IAutoMovieVector3): number => {
    const coords: Float64Array = readVertexCoords();
    const first: IHullSegmentVertex = SHARED_SUPPORTS[0]!;
    support(coords, a.x - cx, a.y - cy, a.z - cz, a, b, first);
    let simplex: IHullSegmentSimplex = SHARED_FIRST;
    let reduced: IHullSegmentSimplex = SHARED_SECOND;
    isolateHullSegmentVertex(simplex, first);
    let used: number = 1;
    let v: IAutoMovieVector3 = first.w;
    let parameter: number = first.end;
    for (let step: number = 0; step < limit; step++) {
      const vx: number = v.x;
      const vy: number = v.y;
      const vz: number = v.z;
      const vv: number = vx * vx + vy * vy + vz * vz;
      if (vv <= toleranceSquared) return deepest(a, b) ?? parameter;
      // Keep active support records intact while adding the fourth possible one.
      let free: number = 0;
      while ((used & (1 << free)) !== 0) ++free;
      const next: IHullSegmentVertex = SHARED_SUPPORTS[free]!;
      support(coords, -vx, -vy, -vz, a, b, next);
      // The difference lies where v.x >= v.w, so |v| - v.w/|v| bounds the gap.
      if (
        vv - (vx * next.w.x + vy * next.w.y + vz * next.w.z) <=
        tolerance * Math.sqrt(vv)
      )
        break;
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
      if (!reduceHullSegmentSimplex(simplex, reduced, SHARED_WORK))
        return (
          deepest(a, b) ??
          readHullSegmentEnclosingParameter(simplex.vertices) ??
          parameter
        );
      const u: IAutoMovieVector3 = combineHullSegmentSimplex(
        reduced,
        SHARED_RAY,
      );
      if (u.x * u.x + u.y * u.y + u.z * u.z >= vv) break;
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
