import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IPhysicalHullMesh } from "./IPhysicalHullMesh";
import type { IPhysicalHullTriangle } from "./IPhysicalHullTriangle";
import { joinPhysicalHullTriangles } from "./joinPhysicalHullTriangles";

// Re-entrancy-guarded overwritten scratch arrays for point coordinates and
// quickhull horizon bookkeeping (zero cross-call caching; reset on exit).
let sharedBusy: boolean = false;
let sharedPx: Float64Array = new Float64Array(64);
let sharedPy: Float64Array = new Float64Array(64);
let sharedPz: Float64Array = new Float64Array(64);
let sharedEdgeByFrom: Int32Array = new Int32Array(64).fill(-1);
let sharedEdgeByTo: Int32Array = new Int32Array(64).fill(-1);

/**
 * Triangulate a point set's convex hull by quickhull, returning both the flat
 * triangle index array and the live face adjacency graph plus discarded
 * (interior or coplanar) point indices.
 *
 * Adapted from Barber, Dobkin & Huhdanpaa (1996) Quickhull algorithm.
 * Triangles wind counter-clockwise seen from outside. Points within
 * `tolerance` of every plane never join, so coplanar points can form several
 * triangles of one plane. Returns an empty mesh when the points span no volume.
 * Throws when a horizon is not one closed loop.
 */
export function buildPhysicalHullMesh(
  points: readonly IAutoMovieVector3[],
  tolerance: number,
): IPhysicalHullMesh {
  const count: number = points.length;
  if (count < 4) return { triangles: [], faces: [], discarded: [] };

  const ownShared: boolean = !sharedBusy;
  if (ownShared) {
    sharedBusy = true;
    if (sharedPx.length < count) {
      const cap: number = Math.max(count, sharedPx.length * 2);
      sharedPx = new Float64Array(cap);
      sharedPy = new Float64Array(cap);
      sharedPz = new Float64Array(cap);
      sharedEdgeByFrom = new Int32Array(cap).fill(-1);
      sharedEdgeByTo = new Int32Array(cap).fill(-1);
    }
  }
  const px: Float64Array = ownShared ? sharedPx : new Float64Array(count);
  const py: Float64Array = ownShared ? sharedPy : new Float64Array(count);
  const pz: Float64Array = ownShared ? sharedPz : new Float64Array(count);
  const edgeByFrom: Int32Array = ownShared
    ? sharedEdgeByFrom
    : new Int32Array(count).fill(-1);
  const edgeByTo: Int32Array = ownShared
    ? sharedEdgeByTo
    : new Int32Array(count).fill(-1);

  try {
    for (let i: number = 0; i < count; ++i) {
      const p: IAutoMovieVector3 = points[i]!;
      px[i] = p.x;
      py[i] = p.y;
      pz[i] = p.z;
    }

    function createTriangle(
      i: number,
      j: number,
      k: number,
    ): IPhysicalHullTriangle {
      const ax: number = px[i]!;
      const ay: number = py[i]!;
      const az: number = pz[i]!;
      const bx: number = px[j]! - ax;
      const by: number = py[j]! - ay;
      const bz: number = pz[j]! - az;
      const cx: number = px[k]! - ax;
      const cy: number = py[k]! - ay;
      const cz: number = pz[k]! - az;
      const x: number = by * cz - bz * cy;
      const y: number = bz * cx - bx * cz;
      const z: number = bx * cy - by * cx;
      const len: number = Math.sqrt(x * x + y * y + z * z) || 1;
      const nx: number = x / len;
      const ny: number = y / len;
      const nz: number = z / len;
      return {
        corners: [i, j, k],
        normal: [nx, ny, nz],
        offset: nx * ax + ny * ay + nz * az,
        neighbours: [null, null, null],
        sides: [0, 0, 0],
        outside: [],
        alive: true,
      };
    }

    // The first tetrahedron: the farthest pair among the axis extremes, the
    // point farthest from their line, and the point farthest from that plane.
    let minXi: number = 0;
    let maxXi: number = 0;
    let minYi: number = 0;
    let maxYi: number = 0;
    let minZi: number = 0;
    let maxZi: number = 0;
    let minX: number = px[0]!;
    let maxX: number = minX;
    let minY: number = py[0]!;
    let maxY: number = minY;
    let minZ: number = pz[0]!;
    let maxZ: number = minZ;
    for (let i: number = 1; i < count; ++i) {
      const x: number = px[i]!;
      const y: number = py[i]!;
      const z: number = pz[i]!;
      if (x < minX) {
        minX = x;
        minXi = i;
      }
      if (x > maxX) {
        maxX = x;
        maxXi = i;
      }
      if (y < minY) {
        minY = y;
        minYi = i;
      }
      if (y > maxY) {
        maxY = y;
        maxYi = i;
      }
      if (z < minZ) {
        minZ = z;
        minZi = i;
      }
      if (z > maxZ) {
        maxZ = z;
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
    if (span <= tolerance) return { triangles: [], faces: [], discarded: [] };
    const ax: number = px[first]!;
    const ay: number = py[first]!;
    const az: number = pz[first]!;
    const dx: number = px[second]! - ax;
    const dy: number = py[second]! - ay;
    const dz: number = pz[second]! - az;
    let third: number = -1;
    let far: number = tolerance * span;
    for (let i: number = 0; i < count; ++i) {
      const rx: number = px[i]! - ax;
      const ry: number = py[i]! - ay;
      const rz: number = pz[i]! - az;
      const cx: number = dy * rz - dz * ry;
      const cy: number = dz * rx - dx * rz;
      const cz: number = dx * ry - dy * rx;
      const area: number = Math.sqrt(cx * cx + cy * cy + cz * cz);
      if (area > far) {
        far = area;
        third = i;
      }
    }
    if (third < 0) return { triangles: [], faces: [], discarded: [] };
    const base: IPhysicalHullTriangle = createTriangle(first, second, third);
    const bnx: number = base.normal[0];
    const bny: number = base.normal[1];
    const bnz: number = base.normal[2];
    const boff: number = base.offset;
    let fourth: number = -1;
    let fourthDistance: number = 0;
    let height: number = tolerance;
    for (let i: number = 0; i < count; ++i) {
      const signed: number = bnx * px[i]! + bny * py[i]! + bnz * pz[i]! - boff;
      const d: number = Math.abs(signed);
      if (d > height) {
        height = d;
        fourth = i;
        fourthDistance = signed;
      }
    }
    if (fourth < 0) return { triangles: [], faces: [], discarded: [] };

    // Wind the base away from the fourth point, then close the three sides.
    const flipped: boolean = fourthDistance > 0;
    const u: number = flipped ? second : first;
    const v: number = flipped ? first : second;
    const faces: IPhysicalHullTriangle[] = [
      flipped ? createTriangle(u, v, third) : base,
      createTriangle(v, u, fourth),
      createTriangle(third, v, fourth),
      createTriangle(u, third, fourth),
    ];
    joinPhysicalHullTriangles(faces[0]!, 0, faces[1]!, 0);
    joinPhysicalHullTriangles(faces[0]!, 1, faces[2]!, 0);
    joinPhysicalHullTriangles(faces[0]!, 2, faces[3]!, 0);
    joinPhysicalHullTriangles(faces[1]!, 1, faces[3]!, 2);
    joinPhysicalHullTriangles(faces[1]!, 2, faces[2]!, 1);
    joinPhysicalHullTriangles(faces[2]!, 2, faces[3]!, 1);

    const pending: IPhysicalHullTriangle[] = [];
    const discarded: number[] = [];
    function file(
      index: number,
      among: readonly IPhysicalHullTriangle[],
    ): void {
      const x: number = px[index]!;
      const y: number = py[index]!;
      const z: number = pz[index]!;
      const len: number = among.length;
      for (let f: number = 0; f < len; ++f) {
        const face: IPhysicalHullTriangle = among[f]!;
        const n: readonly [number, number, number] = face.normal;
        if (n[0] * x + n[1] * y + n[2] * z - face.offset > tolerance) {
          if (face.outside.length === 0) pending.push(face);
          face.outside.push(index);
          return;
        }
      }
      discarded.push(index);
    }
    for (let i: number = 0; i < count; ++i)
      if (i !== first && i !== second && i !== third && i !== fourth)
        file(i, faces);

    const horizonFrom: number[] = [];
    const horizonTo: number[] = [];
    const horizonBeyond: IPhysicalHullTriangle[] = [];
    const horizonSide: number[] = [];

    while (pending.length !== 0) {
      const seed: IPhysicalHullTriangle = pending.pop()!;
      if (!seed.alive) continue;

      // The farthest point filed with this triangle joins the hull.
      const seedOutside: number[] = seed.outside;
      const sn: readonly [number, number, number] = seed.normal;
      const snx: number = sn[0];
      const sny: number = sn[1];
      const snz: number = sn[2];
      const soff: number = seed.offset;
      let apex: number = seedOutside[0]!;
      let best: number = -Infinity;
      for (let oi: number = 0; oi < seedOutside.length; ++oi) {
        const index: number = seedOutside[oi]!;
        const d: number =
          snx * px[index]! + sny * py[index]! + snz * pz[index]! - soff;
        if (d > best) {
          best = d;
          apex = index;
        }
      }
      const ex: number = px[apex]!;
      const ey: number = py[apex]!;
      const ez: number = pz[apex]!;

      // Walk the triangles the point lies in front of, collecting the edges
      // where the walk meets a triangle it does not.
      const visible: IPhysicalHullTriangle[] = [seed];
      horizonFrom.length = 0;
      horizonTo.length = 0;
      horizonBeyond.length = 0;
      horizonSide.length = 0;
      seed.alive = false;
      for (let at: number = 0; at < visible.length; ++at) {
        const face: IPhysicalHullTriangle = visible[at]!;
        for (let edge: number = 0; edge < 3; ++edge) {
          const next: IPhysicalHullTriangle = face.neighbours[edge]!;
          if (!next.alive) continue;
          const nn: readonly [number, number, number] = next.normal;
          if (nn[0] * ex + nn[1] * ey + nn[2] * ez - next.offset > tolerance) {
            next.alive = false;
            visible.push(next);
          } else {
            horizonFrom.push(face.corners[edge]!);
            horizonTo.push(face.corners[edge === 2 ? 0 : edge + 1]!);
            horizonBeyond.push(next);
            horizonSide.push(face.sides[edge]!);
          }
        }
      }

      // One new triangle on every horizon edge, each meeting the next at the
      // horizon vertex they share.
      const horizonCount: number = horizonFrom.length;
      const fan: IPhysicalHullTriangle[] = new Array<IPhysicalHullTriangle>(
        horizonCount,
      );
      try {
        for (let at: number = 0; at < horizonCount; ++at) {
          const from: number = horizonFrom[at]!;
          const to: number = horizonTo[at]!;
          if (edgeByFrom[from] !== -1 || edgeByTo[to] !== -1)
            throw new Error("A hull horizon must be one closed loop");
          edgeByFrom[from] = at;
          edgeByTo[to] = at;
          const created: IPhysicalHullTriangle = createTriangle(from, to, apex);
          joinPhysicalHullTriangles(
            created,
            0,
            horizonBeyond[at]!,
            horizonSide[at]!,
          );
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
          edgeByFrom[horizonFrom[at]!] = -1;
          edgeByTo[horizonTo[at]!] = -1;
        }
      }
      for (let i: number = 0; i < horizonCount; ++i) faces.push(fan[i]!);
      for (let vi: number = 0; vi < visible.length; ++vi) {
        const outList: number[] = visible[vi]!.outside;
        for (let oi: number = 0; oi < outList.length; ++oi) {
          const index: number = outList[oi]!;
          if (index !== apex) file(index, fan);
        }
      }
    }

    const aliveFaces: IPhysicalHullTriangle[] = [];
    const triangles: number[] = [];
    for (let i: number = 0; i < faces.length; ++i) {
      const face: IPhysicalHullTriangle = faces[i]!;
      if (face.alive) {
        aliveFaces.push(face);
        triangles.push(face.corners[0]!, face.corners[1]!, face.corners[2]!);
      }
    }
    return { triangles, faces: aliveFaces, discarded };
  } finally {
    if (ownShared) sharedBusy = false;
  }
}
