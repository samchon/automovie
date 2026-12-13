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
  let minXi: number = 0;
  let maxXi: number = 0;
  let minYi: number = 0;
  let maxYi: number = 0;
  let minZi: number = 0;
  let maxZi: number = 0;
  const p0: IAutoMovieVector3 = points[0]!;
  let minX: number = p0.x;
  let maxX: number = p0.x;
  let minY: number = p0.y;
  let maxY: number = p0.y;
  let minZ: number = p0.z;
  let maxZ: number = p0.z;
  for (let i: number = 1; i < count; ++i) {
    const p: IAutoMovieVector3 = points[i]!;
    if (p.x < minX) {
      minX = p.x;
      minXi = i;
    }
    if (p.x > maxX) {
      maxX = p.x;
      maxXi = i;
    }
    if (p.y < minY) {
      minY = p.y;
      minYi = i;
    }
    if (p.y > maxY) {
      maxY = p.y;
      maxYi = i;
    }
    if (p.z < minZ) {
      minZ = p.z;
      minZi = i;
    }
    if (p.z > maxZ) {
      maxZ = p.z;
      maxZi = i;
    }
  }
  let first: number = minXi;
  let second: number = maxXi;
  let span: number = maxX - minX;
  if (maxY - minY > span) {
    span = maxY - minY;
    first = minYi;
    second = maxYi;
  }
  if (maxZ - minZ > span) {
    span = maxZ - minZ;
    first = minZi;
    second = maxZi;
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
  const edgeByFrom: Int32Array = new Int32Array(count).fill(-1);
  const edgeByTo: Int32Array = new Int32Array(count).fill(-1);
  function file(index: number, among: readonly IPhysicalHullTriangle[]): void {
    const p: IAutoMovieVector3 = points[index]!;
    const px: number = p.x;
    const py: number = p.y;
    const pz: number = p.z;
    for (let f: number = 0; f < among.length; ++f) {
      const face: IPhysicalHullTriangle = among[f]!;
      const n: readonly [number, number, number] = face.normal;
      if (n[0] * px + n[1] * py + n[2] * pz - face.offset > tolerance) {
        if (face.outside.length === 0) pending.push(face);
        face.outside.push(index);
        return;
      }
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
    try {
      for (let at: number = 0; at < horizonCount; ++at) {
        const edge: IPhysicalHullHorizonEdge = horizon[at]!;
        if (edgeByFrom[edge.from] !== -1 || edgeByTo[edge.to] !== -1)
          throw new Error("A hull horizon must be one closed loop");
        edgeByFrom[edge.from] = at;
        edgeByTo[edge.to] = at;
        const created: IPhysicalHullTriangle = createPhysicalHullTriangle(
          points,
          edge.from,
          edge.to,
          apex,
        );
        joinPhysicalHullTriangles(created, 0, edge.beyond, edge.side);
        fan[at] = created;
      }
      for (let i: number = 0; i < horizonCount; ++i) {
        const created: IPhysicalHullTriangle = fan[i]!;
        const c0: number = created.corners[0]!;
        const c1: number = created.corners[1]!;
        const afterIdx: number = edgeByFrom[c1]!;
        const beforeIdx: number = edgeByTo[c0]!;
        if (afterIdx < 0 || beforeIdx < 0)
          throw new Error("A hull horizon must be one closed loop");
        // The fan's triangles meet along the edges to and from the apex.
        created.neighbours[1] = fan[afterIdx]!;
        created.sides[1] = 2;
        created.neighbours[2] = fan[beforeIdx]!;
        created.sides[2] = 1;
      }
    } finally {
      for (let at: number = 0; at < horizonCount; ++at) {
        const edge: IPhysicalHullHorizonEdge = horizon[at]!;
        edgeByFrom[edge.from] = -1;
        edgeByTo[edge.to] = -1;
      }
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
