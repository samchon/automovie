import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hypotBinary64 } from "../../binary64/binary64Operations/hypotBinary64";
import { weldDistance } from "../../mesh-topology/weldDistance";
import type { IPhysicalHullMesh } from "./IPhysicalHullMesh";
import type { IPhysicalHullPlaneFace } from "./IPhysicalHullPlaneFace";
import type { IPhysicalHullPlaneResult } from "./IPhysicalHullPlaneResult";
import type { IPhysicalHullTriangle } from "./IPhysicalHullTriangle";
import { buildPhysicalHullMesh } from "./buildPhysicalHullMesh";
import { physicalHullPlanes } from "./physicalHullPlanes";
import { preparePhysicalHullLoop } from "./preparePhysicalHullLoop";
import { summarizePhysicalHullFaces } from "./summarizePhysicalHullFaces";

/**
 * The faces of the convex hull of a point set: each face's outward unit
 * normal, its plane offset along that normal and its vertex loop, counter
 * clockwise seen from outside.
 *
 * A plane through three points is a face when no point lies in front of it;
 * every point on that plane then belongs to the face, and their planar convex
 * hull (Andrew's monotone chain) orders the loop. Points that stand off a
 * plane by no more than the weld distance of their coordinates count as on it, so a flat ring of many points yields one face
 * rather than a fan of slivers. A point set that spans no volume has no
 * face.
 *
 * Every call searches afresh; a shape that is queried repeatedly carries its
 * hull on its record (`createPhysicalHullShape`) instead of calling this
 * again.
 *
 * @reference [Jolt Physics](https://github.com/jrouwe/JoltPhysics): the merging of
 * coplanar faces
 * @param points Shape-local points, metres.
 * @returns The hull's faces, its vertices, the mean of its vertices, the
 *   radii about that mean of a sphere containing the hull and of one inside
 *   it, and how deep any input point lies below the surface.
 */
export function buildPhysicalHullFaces(
  points: readonly IAutoMovieVector3[],
  includeTables: boolean = true,
): IAutoMoviePhysicalHullFaces.IHull {
  const count: number = points.length;
  let minX: number = Infinity;
  let maxX: number = -Infinity;
  let minY: number = Infinity;
  let maxY: number = -Infinity;
  let minZ: number = Infinity;
  let maxZ: number = -Infinity;
  let minXi: number = 0;
  let maxXi: number = 0;
  let minYi: number = 0;
  let maxYi: number = 0;
  let minZi: number = 0;
  let maxZi: number = 0;
  let reach: number = 0;
  for (let i: number = 0; i < count; ++i) {
    const pi: IAutoMovieVector3 = points[i]!;
    const ix: number = pi.x;
    const iy: number = pi.y;
    const iz: number = pi.z;
    if (ix < minX) {
      minX = ix;
      minXi = i;
    }
    if (ix > maxX) {
      maxX = ix;
      maxXi = i;
    }
    if (iy < minY) {
      minY = iy;
      minYi = i;
    }
    if (iy > maxY) {
      maxY = iy;
      maxYi = i;
    }
    if (iz < minZ) {
      minZ = iz;
      minZi = i;
    }
    if (iz > maxZ) {
      maxZ = iz;
      maxZi = i;
    }
    reach = Math.max(reach, Math.abs(ix), Math.abs(iy), Math.abs(iz));
  }
  const extentUpper: number =
    count > 0 ? hypotBinary64(maxX - minX, maxY - minY, maxZ - minZ) : 0;
  let lowerSq: number = 0;
  if (count > 1) {
    const extremes: readonly number[] = [
      minXi,
      maxXi,
      minYi,
      maxYi,
      minZi,
      maxZi,
    ];
    for (let a: number = 0; a < 6; ++a) {
      const pa: IAutoMovieVector3 = points[extremes[a]!]!;
      for (let b: number = a + 1; b < 6; ++b) {
        const pb: IAutoMovieVector3 = points[extremes[b]!]!;
        const dx: number = pb.x - pa.x;
        const dy: number = pb.y - pa.y;
        const dz: number = pb.z - pa.z;
        const sq: number = dx * dx + dy * dy + dz * dz;
        if (sq > lowerSq) lowerSq = sq;
      }
    }
  }
  const tolerance: number = weldDistance(reach);
  // Bracket the exact diameter `D` by `sqrt(lowerSq) <= D <= extentUpper` so
  // the O(N^2) exact diameter is evaluated lazily only in the narrow ambiguous band.
  const minAreaLower: number = tolerance * Math.sqrt(lowerSq);
  const minAreaUpper: number =
    tolerance * extentUpper * (1 + 4 * Number.EPSILON);
  const strictBehind: number = -4 * tolerance;
  let exactExtent: number | undefined;
  function readExactExtent(): number {
    if (exactExtent !== undefined) return exactExtent;
    let maxSquared: number = 0;
    for (let i: number = 0; i < count; ++i) {
      const pi: IAutoMovieVector3 = points[i]!;
      const ix: number = pi.x;
      const iy: number = pi.y;
      const iz: number = pi.z;
      for (let j: number = i + 1; j < count; ++j) {
        const pj: IAutoMovieVector3 = points[j]!;
        const dx: number = pj.x - ix;
        const dy: number = pj.y - iy;
        const dz: number = pj.z - iz;
        const sq: number = dx * dx + dy * dy + dz * dz;
        if (sq > maxSquared) maxSquared = sq;
      }
    }
    exactExtent = Math.sqrt(maxSquared);
    return exactExtent;
  }

  const mesh: IPhysicalHullMesh = buildPhysicalHullMesh(points, tolerance);
  const aliveFaces: readonly IPhysicalHullTriangle[] = mesh.faces;
  const discarded: readonly number[] = mesh.discarded;
  const discardedCount: number = discarded.length;

  const merged: ITripledFace[] = [];
  const fallbackTriangles: number[] = [];
  const used: boolean[] = new Array<boolean>(count).fill(false);

  const vMark: Int32Array = new Int32Array(count);
  let localStamp: number = 0;

  let readLoop:
    | ReturnType<typeof preparePhysicalHullLoop>
    | undefined;
  const emptyMember: readonly boolean[] = [];

  // Merge coplanar quickhull triangles via dual-graph BFS (Jolt/Qhull face
  // merging). By convex polytope 1-skeleton unimodality, once every boundary
  // neighbour's opposite vertex and every discarded point lies strictly behind
  // the component's earliest-triple plane (`< -4 * tolerance`), the component
  // is provably a complete, isolated convex face without scanning all N points.
  const comp: IPhysicalHullTriangle[] = [];
  const verts: number[] = [];
  const extOpp: number[] = [];

  for (let fi: number = 0; fi < aliveFaces.length; ++fi) {
    const seed: IPhysicalHullTriangle = aliveFaces[fi]!;
    if (!seed.alive) continue;
    seed.alive = false;

    localStamp++;
    const stamp: number = localStamp;

    comp.length = 0;
    verts.length = 0;
    extOpp.length = 0;
    comp.push(seed);
    for (let c: number = 0; c < 3; ++c) {
      const idx: number = seed.corners[c]!;
      vMark[idx] = stamp;
      verts.push(idx);
    }

    const sn: readonly [number, number, number] = seed.normal;
    const snx: number = sn[0];
    const sny: number = sn[1];
    const snz: number = sn[2];
    const soff: number = seed.offset;
    let clean: boolean = tolerance > 0;

    for (let ci: number = 0; ci < comp.length; ++ci) {
      const cur: IPhysicalHullTriangle = comp[ci]!;
      for (let e: number = 0; e < 3; ++e) {
        const nb: IPhysicalHullTriangle | null = cur.neighbours[e]!;
        if (nb === null) {
          clean = false;
          continue;
        }
        const side: number = cur.sides[e]!;
        const oppIdx: number =
          nb.corners[side === 0 ? 2 : side === 1 ? 0 : 1]!;
        if (nb.alive) {
          const opp: IAutoMovieVector3 = points[oppIdx]!;
          const d: number =
            snx * opp.x + sny * opp.y + snz * opp.z - soff;
          if (d >= strictBehind) {
            nb.alive = false;
            comp.push(nb);
            if (vMark[oppIdx] !== stamp) {
              vMark[oppIdx] = stamp;
              verts.push(oppIdx);
            }
          } else {
            extOpp.push(oppIdx);
          }
        } else if (vMark[oppIdx] !== stamp) {
          // Neighbour belongs to an already-visited component: record its
          // opposite vertex to certify separation from this face's plane.
          extOpp.push(oppIdx);
        }
      }
    }

    if (clean) {
      // Insertion-sort component vertices ascending (typically 3–16 ints).
      const vCount: number = verts.length;
      for (let a: number = 1; a < vCount; ++a) {
        const key: number = verts[a]!;
        let b: number = a - 1;
        while (b >= 0 && verts[b]! > key) {
          verts[b + 1] = verts[b]!;
          --b;
        }
        verts[b + 1] = key;
      }

      // Earliest non-collinear triple in ascending index order.
      let t0: number = -1;
      let t1: number = -1;
      let t2: number = -1;
      let nx: number = 0;
      let ny: number = 0;
      let nz: number = 0;
      let offset: number = 0;
      tripleSearch: for (let a: number = 0; a < vCount; ++a) {
        const ia: number = verts[a]!;
        const pa: IAutoMovieVector3 = points[ia]!;
        for (let b: number = a + 1; b < vCount; ++b) {
          const ib: number = verts[b]!;
          const pb: IAutoMovieVector3 = points[ib]!;
          const ax: number = pb.x - pa.x;
          const ay: number = pb.y - pa.y;
          const az: number = pb.z - pa.z;
          for (let c: number = b + 1; c < vCount; ++c) {
            const ic: number = verts[c]!;
            const pc: IAutoMovieVector3 = points[ic]!;
            const bx: number = pc.x - pa.x;
            const by: number = pc.y - pa.y;
            const bz: number = pc.z - pa.z;
            const rx: number = ay * bz - az * by;
            const ry: number = az * bx - ax * bz;
            const rz: number = ax * by - ay * bx;
            const area: number = hypotBinary64(rx, ry, rz);
            const passes: boolean =
              area > minAreaUpper
                ? true
                : area <= minAreaLower
                  ? false
                  : area > tolerance * readExactExtent();
            if (passes) {
              const inv: number = 1 / area;
              nx = rx * inv;
              ny = ry * inv;
              nz = rz * inv;
              offset = nx * pa.x + ny * pa.y + nz * pa.z;
              if (nx * snx + ny * sny + nz * snz < 0) {
                nx = -nx;
                ny = -ny;
                nz = -nz;
                offset = -offset;
              }
              t0 = ia;
              t1 = ib;
              t2 = ic;
              break tripleSearch;
            }
          }
        }
      }

      let valid: boolean = t0 >= 0;
      // Every component vertex must lie within `tolerance` of the earliest-triple plane.
      if (valid && vCount > 3) {
        for (let a: number = 0; a < vCount; ++a) {
          const p: IAutoMovieVector3 = points[verts[a]!]!;
          const d: number = nx * p.x + ny * p.y + nz * p.z - offset;
          if (d > tolerance || d < -tolerance) {
            valid = false;
            break;
          }
        }
      }
      // Every external neighbour opposite vertex must lie strictly behind.
      if (valid) {
        for (let ei: number = 0; ei < extOpp.length; ++ei) {
          const p: IAutoMovieVector3 = points[extOpp[ei]!]!;
          if (nx * p.x + ny * p.y + nz * p.z - offset >= strictBehind) {
            valid = false;
            break;
          }
        }
      }
      // Every discarded (interior or coplanar) input point must lie strictly behind.
      if (valid && discardedCount > 0) {
        for (let di: number = 0; di < discardedCount; ++di) {
          const p: IAutoMovieVector3 = points[discarded[di]!]!;
          if (nx * p.x + ny * p.y + nz * p.z - offset >= strictBehind) {
            valid = false;
            break;
          }
        }
      }

      if (valid) {
        const normal: IAutoMovieVector3 = { x: nx, y: ny, z: nz };
        let loop: IAutoMovieVector3[] | null =
          vCount <= 4
            ? orderSmallLoop(points, verts, vCount, nx, ny, nz)
            : null;
        if (loop !== null) {
          for (let a: number = 0; a < vCount; ++a) used[verts[a]!] = true;
        } else {
          readLoop ??= preparePhysicalHullLoop(points);
          const indices: number[] = readLoop(emptyMember, normal, verts);
          loop = new Array<IAutoMovieVector3>(indices.length);
          for (let a: number = 0; a < indices.length; ++a) {
            const idx: number = indices[a]!;
            used[idx] = true;
            loop[a] = points[idx]!;
          }
        }
        merged.push({
          t0,
          t1,
          t2,
          face: { normal, offset, loop },
        });
        continue;
      }
    }

    // Fall back to exact `physicalHullPlanes` for this component's triangles.
    for (let ci: number = 0; ci < comp.length; ++ci) {
      const tri: IPhysicalHullTriangle = comp[ci]!;
      fallbackTriangles.push(tri.corners[0], tri.corners[1], tri.corners[2]);
    }
  }

  let faces: IAutoMoviePhysicalHullFaces.IFace[];
  if (fallbackTriangles.length === 0) {
    merged.sort(
      (a: ITripledFace, b: ITripledFace): number =>
        a.t0 - b.t0 || a.t1 - b.t1 || a.t2 - b.t2,
    );
    faces = new Array<IAutoMoviePhysicalHullFaces.IFace>(merged.length);
    for (let i: number = 0; i < merged.length; ++i) faces[i] = merged[i]!.face;
  } else {
    const planes: IPhysicalHullPlaneResult = physicalHullPlanes(
      points,
      readExactExtent(),
      tolerance,
      fallbackTriangles,
      false,
    )!;
    const fallbackCount: number = planes.faces.length;
    if (merged.length === 0) {
      faces = new Array<IAutoMoviePhysicalHullFaces.IFace>(fallbackCount);
      for (let i: number = 0; i < fallbackCount; ++i) {
        const pf: IPhysicalHullPlaneFace = planes.faces[i]!;
        const loop: IAutoMovieVector3[] = new Array<IAutoMovieVector3>(
          pf.loop.length,
        );
        for (let k: number = 0; k < pf.loop.length; ++k) {
          const idx: number = pf.loop[k]!;
          used[idx] = true;
          loop[k] = points[idx]!;
        }
        faces[i] = { normal: pf.normal, offset: pf.offset, loop };
      }
    } else {
      const combined: ITripledFace[] = merged;
      for (let i: number = 0; i < fallbackCount; ++i) {
        const pf: IPhysicalHullPlaneFace = planes.faces[i]!;
        const loop: IAutoMovieVector3[] = new Array<IAutoMovieVector3>(
          pf.loop.length,
        );
        for (let k: number = 0; k < pf.loop.length; ++k) {
          const idx: number = pf.loop[k]!;
          used[idx] = true;
          loop[k] = points[idx]!;
        }
        combined.push({
          t0: planes.triples[3 * i]!,
          t1: planes.triples[3 * i + 1]!,
          t2: planes.triples[3 * i + 2]!,
          face: { normal: pf.normal, offset: pf.offset, loop },
        });
      }
      combined.sort(
        (a: ITripledFace, b: ITripledFace): number =>
          a.t0 - b.t0 || a.t1 - b.t1 || a.t2 - b.t2,
      );
      faces = new Array<IAutoMoviePhysicalHullFaces.IFace>(combined.length);
      for (let i: number = 0; i < combined.length; ++i)
        faces[i] = combined[i]!.face;
    }
  }

  return summarizePhysicalHullFaces(
    points,
    faces,
    used,
    tolerance,
    includeTables,
  );
}

interface ITripledFace {
  readonly t0: number;
  readonly t1: number;
  readonly t2: number;
  readonly face: IAutoMoviePhysicalHullFaces.IFace;
}

/**
 * Compute an in-plane basis `(u, v)` matching `preparePhysicalHullLoop` and
 * order 3 or 4 coplanar convex-polygon vertices counter-clockwise starting at
 * the minimum `(u, v)` vertex. Returns `null` if collinear/non-convex so the
 * caller falls back to Andrew's monotone chain.
 */
function orderSmallLoop(
  points: readonly IAutoMovieVector3[],
  verts: readonly number[],
  vCount: number,
  nx: number,
  ny: number,
  nz: number,
): IAutoMovieVector3[] | null {
  const anx: number = Math.abs(nx);
  const any: number = Math.abs(ny);
  const anz: number = Math.abs(nz);
  let ux: number;
  let uy: number;
  let uz: number;
  if (anx <= any && anx <= anz) {
    ux = 0;
    uy = nz;
    uz = -ny;
  } else if (any <= anz) {
    ux = -nz;
    uy = 0;
    uz = nx;
  } else {
    ux = ny;
    uy = -nx;
    uz = 0;
  }
  const uLen: number = hypotBinary64(ux, uy, uz);
  if (uLen === 0) return null;
  const inv: number = 1 / uLen;
  ux *= inv;
  uy *= inv;
  uz *= inv;
  const vx: number = ny * uz - nz * uy;
  const vy: number = nz * ux - nx * uz;
  const vz: number = nx * uy - ny * ux;

  if (vCount === 3) {
    let a: IAutoMovieVector3 = points[verts[0]!]!;
    let b: IAutoMovieVector3 = points[verts[1]!]!;
    let c: IAutoMovieVector3 = points[verts[2]!]!;
    let x0: number = a.x * ux + a.y * uy + a.z * uz;
    let y0: number = a.x * vx + a.y * vy + a.z * vz;
    let x1: number = b.x * ux + b.y * uy + b.z * uz;
    let y1: number = b.x * vx + b.y * vy + b.z * vz;
    let x2: number = c.x * ux + c.y * uy + c.z * uz;
    let y2: number = c.x * vx + c.y * vy + c.z * vz;
    if (x1 < x0 || (x1 === x0 && y1 < y0)) {
      const tp: IAutoMovieVector3 = a;
      const tx: number = x0;
      const ty: number = y0;
      a = b;
      x0 = x1;
      y0 = y1;
      b = tp;
      x1 = tx;
      y1 = ty;
    }
    if (x2 < x0 || (x2 === x0 && y2 < y0)) {
      const tp: IAutoMovieVector3 = a;
      const tx: number = x0;
      const ty: number = y0;
      a = c;
      x0 = x2;
      y0 = y2;
      c = tp;
      x2 = tx;
      y2 = ty;
    }
    const cross2d: number = (x1 - x0) * (y2 - y0) - (y1 - y0) * (x2 - x0);
    if (cross2d > 0) return [a, b, c];
    if (cross2d < 0) return [a, c, b];
    return null;
  }

  // Strictly convex 4-vertex quad fast path: sort by polar angle about the
  // minimum (u, v) vertex and verify strict convexity (every turn > 0).
  let p0: IAutoMovieVector3 = points[verts[0]!]!;
  let p1: IAutoMovieVector3 = points[verts[1]!]!;
  let p2: IAutoMovieVector3 = points[verts[2]!]!;
  let p3: IAutoMovieVector3 = points[verts[3]!]!;
  let x0: number = p0.x * ux + p0.y * uy + p0.z * uz;
  let y0: number = p0.x * vx + p0.y * vy + p0.z * vz;
  let x1: number = p1.x * ux + p1.y * uy + p1.z * uz;
  let y1: number = p1.x * vx + p1.y * vy + p1.z * vz;
  let x2: number = p2.x * ux + p2.y * uy + p2.z * uz;
  let y2: number = p2.x * vx + p2.y * vy + p2.z * vz;
  let x3: number = p3.x * ux + p3.y * uy + p3.z * uz;
  let y3: number = p3.x * vx + p3.y * vy + p3.z * vz;
  if (x1 < x0 || (x1 === x0 && y1 < y0)) {
    const tp: IAutoMovieVector3 = p0;
    const tx: number = x0;
    const ty: number = y0;
    p0 = p1;
    x0 = x1;
    y0 = y1;
    p1 = tp;
    x1 = tx;
    y1 = ty;
  }
  if (x2 < x0 || (x2 === x0 && y2 < y0)) {
    const tp: IAutoMovieVector3 = p0;
    const tx: number = x0;
    const ty: number = y0;
    p0 = p2;
    x0 = x2;
    y0 = y2;
    p2 = tp;
    x2 = tx;
    y2 = ty;
  }
  if (x3 < x0 || (x3 === x0 && y3 < y0)) {
    const tp: IAutoMovieVector3 = p0;
    const tx: number = x0;
    const ty: number = y0;
    p0 = p3;
    x0 = x3;
    y0 = y3;
    p3 = tp;
    x3 = tx;
    y3 = ty;
  }
  // Order p1, p2, p3 counter-clockwise around p0 via 3-element sorting network.
  if ((x1 - x0) * (y2 - y0) - (y1 - y0) * (x2 - x0) < 0) {
    const tp: IAutoMovieVector3 = p1;
    const tx: number = x1;
    const ty: number = y1;
    p1 = p2;
    x1 = x2;
    y1 = y2;
    p2 = tp;
    x2 = tx;
    y2 = ty;
  }
  if ((x2 - x0) * (y3 - y0) - (y2 - y0) * (x3 - x0) < 0) {
    const tp: IAutoMovieVector3 = p2;
    const tx: number = x2;
    const ty: number = y2;
    p2 = p3;
    x2 = x3;
    y2 = y3;
    p3 = tp;
    x3 = tx;
    y3 = ty;
  }
  if ((x1 - x0) * (y2 - y0) - (y1 - y0) * (x2 - x0) < 0) {
    const tp: IAutoMovieVector3 = p1;
    const tx: number = x1;
    const ty: number = y1;
    p1 = p2;
    x1 = x2;
    y1 = y2;
    p2 = tp;
    x2 = tx;
    y2 = ty;
  }
  // Verify all 4 corners make strictly positive CCW turns (no interior/collinear 4th vertex).
  if (
    (x1 - x0) * (y2 - y1) - (y1 - y0) * (x2 - x1) > 0 &&
    (x2 - x1) * (y3 - y2) - (y2 - y1) * (x3 - x2) > 0 &&
    (x3 - x2) * (y0 - y3) - (y3 - y2) * (x0 - x3) > 0 &&
    (x0 - x3) * (y1 - y0) - (y0 - y3) * (x1 - x0) > 0
  )
    return [p0, p1, p2, p3];
  return null;
}
