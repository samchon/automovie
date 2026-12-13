import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IPhysicalHullHorizonEdge } from "./IPhysicalHullHorizonEdge";
import type { IPhysicalHullTriangle } from "./IPhysicalHullTriangle";
import { createPhysicalHullTriangle } from "./createPhysicalHullTriangle";
import { joinPhysicalHullTriangles } from "./joinPhysicalHullTriangles";
import { readPhysicalHullTriangleDistance } from "./readPhysicalHullTriangleDistance";

/**
 * Triangulate a point set's convex hull by quickhull.
 *
 * Triangles wind counter-clockwise seen from outside. The hull starts from a
 * tetrahedron of extreme points and adds each triangle's farthest outside
 * point, replacing the visible region by a fan to its horizon. Points within
 * `tolerance` of every plane never join, so coplanar points can form several
 * triangles of one plane. Returns no triangles when the points span no volume.
 * Throws when a horizon is not one closed loop.
 */
export function physicalHullTriangles(
  points: readonly IAutoMovieVector3[],
  tolerance: number,
): number[] {
  const count: number = points.length;
  if (count < 4) return [];

  // The first tetrahedron: the farthest pair among the axis extremes, the
  // point farthest from their line, and the point farthest from that plane.
  let first: number = 0;
  let second: number = 0;
  let span: number = -1;
  for (const axis of ["x", "y", "z"] as const) {
    let low: number = 0;
    let high: number = 0;
    for (let i: number = 1; i < count; i++) {
      if (points[i]![axis] < points[low]![axis]) low = i;
      if (points[i]![axis] > points[high]![axis]) high = i;
    }
    const length: number = points[high]![axis] - points[low]![axis];
    if (length > span) {
      span = length;
      first = low;
      second = high;
    }
  }
  if (span <= tolerance) return [];
  const a: IAutoMovieVector3 = points[first]!;
  const b: IAutoMovieVector3 = points[second]!;
  const dx: number = b.x - a.x;
  const dy: number = b.y - a.y;
  const dz: number = b.z - a.z;
  let third: number = -1;
  let far: number = tolerance * span;
  for (let i: number = 0; i < count; i++) {
    const p: IAutoMovieVector3 = points[i]!;
    const x: number = dy * (p.z - a.z) - dz * (p.y - a.y);
    const y: number = dz * (p.x - a.x) - dx * (p.z - a.z);
    const z: number = dx * (p.y - a.y) - dy * (p.x - a.x);
    const area: number = Math.sqrt(x * x + y * y + z * z);
    if (area > far) {
      far = area;
      third = i;
    }
  }
  if (third < 0) return [];
  const base: IPhysicalHullTriangle = createPhysicalHullTriangle(
    points,
    first,
    second,
    third,
  );
  let fourth: number = -1;
  let fourthDistance: number = 0;
  let height: number = tolerance;
  for (let i: number = 0; i < count; i++) {
    const signed: number = readPhysicalHullTriangleDistance(base, points[i]!);
    const d: number = Math.abs(signed);
    if (d > height) {
      height = d;
      fourth = i;
      fourthDistance = signed;
    }
  }
  if (fourth < 0) return [];

  // Wind the base away from the fourth point, then close the three sides.
  const flipped: boolean = fourthDistance > 0;
  const u: number = flipped ? second : first;
  const v: number = flipped ? first : second;
  const faces: IPhysicalHullTriangle[] = [
    flipped ? createPhysicalHullTriangle(points, u, v, third) : base,
    createPhysicalHullTriangle(points, v, u, fourth),
    createPhysicalHullTriangle(points, third, v, fourth),
    createPhysicalHullTriangle(points, u, third, fourth),
  ];
  joinPhysicalHullTriangles(faces[0]!, 0, faces[1]!, 0);
  joinPhysicalHullTriangles(faces[0]!, 1, faces[2]!, 0);
  joinPhysicalHullTriangles(faces[0]!, 2, faces[3]!, 0);
  joinPhysicalHullTriangles(faces[1]!, 1, faces[3]!, 2);
  joinPhysicalHullTriangles(faces[1]!, 2, faces[2]!, 1);
  joinPhysicalHullTriangles(faces[2]!, 2, faces[3]!, 1);

  const pending: IPhysicalHullTriangle[] = [];
  function file(index: number, among: readonly IPhysicalHullTriangle[]): void {
    for (const face of among)
      if (readPhysicalHullTriangleDistance(face, points[index]!) > tolerance) {
        if (face.outside.length === 0) pending.push(face);
        face.outside.push(index);
        return;
      }
  }
  for (let i: number = 0; i < count; i++)
    if (i !== first && i !== second && i !== third && i !== fourth)
      file(i, faces);

  while (pending.length !== 0) {
    const seed: IPhysicalHullTriangle = pending.pop()!;
    if (!seed.alive) continue;

    // The farthest point filed with this triangle joins the hull.
    let apex: number = seed.outside[0]!;
    let best: number = -Infinity;
    for (const index of seed.outside) {
      const d: number = readPhysicalHullTriangleDistance(seed, points[index]!);
      if (d > best) {
        best = d;
        apex = index;
      }
    }
    const eye: IAutoMovieVector3 = points[apex]!;

    // Walk the triangles the point lies in front of, collecting the edges
    // where the walk meets a triangle it does not.
    const visible: IPhysicalHullTriangle[] = [seed];
    const horizon: IPhysicalHullHorizonEdge[] = [];
    seed.alive = false;
    for (let at: number = 0; at < visible.length; at++) {
      const face: IPhysicalHullTriangle = visible[at]!;
      for (let edge: number = 0; edge < 3; edge++) {
        const next: IPhysicalHullTriangle = face.neighbours[edge]!;
        if (!next.alive) continue;
        if (readPhysicalHullTriangleDistance(next, eye) > tolerance) {
          next.alive = false;
          visible.push(next);
        } else
          horizon.push({
            from: face.corners[edge]!,
            to: face.corners[(edge + 1) % 3]!,
            beyond: next,
            side: face.sides[edge]!,
          });
      }
    }

    // One new triangle on every horizon edge, each meeting the next at the
    // horizon vertex they share.
    const horizonCount: number = horizon.length;
    const fan: IPhysicalHullTriangle[] = new Array<IPhysicalHullTriangle>(
      horizonCount,
    );
    for (let at: number = 0; at < horizonCount; ++at) {
      const edge: IPhysicalHullHorizonEdge = horizon[at]!;
      const created: IPhysicalHullTriangle = createPhysicalHullTriangle(
        points,
        edge.from,
        edge.to,
        apex,
      );
      joinPhysicalHullTriangles(created, 0, edge.beyond, edge.side);
      for (let prev: number = 0; prev < at; ++prev) {
        const earlier: IPhysicalHullHorizonEdge = horizon[prev]!;
        if (earlier.from === edge.from || earlier.to === edge.to)
          throw new Error("A hull horizon must be one closed loop");
      }
      fan[at] = created;
    }
    for (let i: number = 0; i < horizonCount; ++i) {
      const created: IPhysicalHullTriangle = fan[i]!;
      const c0: number = created.corners[0]!;
      const c1: number = created.corners[1]!;
      let after: IPhysicalHullTriangle | undefined;
      let before: IPhysicalHullTriangle | undefined;
      for (let j: number = 0; j < horizonCount; ++j) {
        const next: IPhysicalHullTriangle = fan[j]!;
        if (after === undefined && next.corners[0] === c1) after = next;
        if (before === undefined && next.corners[1] === c0) before = next;
      }
      if (after === undefined || before === undefined)
        throw new Error("A hull horizon must be one closed loop");
      // The fan's triangles meet along the edges to and from the apex.
      created.neighbours[1] = after;
      created.sides[1] = 2;
      created.neighbours[2] = before;
      created.sides[2] = 1;
    }
    faces.push(...fan);
    for (const face of visible)
      for (const index of face.outside) if (index !== apex) file(index, fan);
  }

  const out: number[] = [];
  for (const face of faces)
    if (face.alive)
      out.push(face.corners[0]!, face.corners[1]!, face.corners[2]!);
  return out;
}
