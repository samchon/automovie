import type { IAutoMovieVector3 } from "@automovie/interface";

import { closestPointOnTriangle } from "../triangle-geometry/closestPointOnTriangle";
import type { IReducedMeshCertificate } from "./IReducedMeshCertificate";

const OUTWARD_SCALE: number = 1 + 4 * Number.EPSILON;
const COPLANAR_DOT: number = 1 - 1e-12;
const MAX_SUBDIV_DEPTH: number = 5;
const RAD2DEG: number = 180 / Math.PI;

interface IPreparedSurface {
  readonly count: number;
  readonly verts: Int32Array;
  readonly aabb: Float64Array;
  readonly normals: Float64Array;
}

/**
 * Certify a reduced mesh against its source over every interior point in both
 * directions (source -> reduced and reduced -> source) using convex triangle
 * and convex coplanar-quad cover before bounded midpoint subdivision.
 */
export function certifyReducedMesh(
  positions: ArrayLike<number>,
  sourceIndices: ArrayLike<number>,
  reducedVertices: readonly number[],
  reducedIndices: readonly number[],
  error: number,
  locked: Uint8Array,
  lockedVertexCount: number,
  digest: string,
): IReducedMeshCertificate {
  const vertexCount: number = Math.floor(positions.length / 3);
  const sourceTriangleCount: number = Math.floor(sourceIndices.length / 3);
  const reducedTriangleCount: number = Math.floor(reducedIndices.length / 3);
  const bounds = computeBounds(positions, vertexCount);

  const fail = (
    reason: IReducedMeshCertificate["reason"],
    forwardError: number = Infinity,
    reverseError: number = Infinity,
    maxNormalAngleDegrees: number = 180,
    subdivisions: number = 0,
  ): IReducedMeshCertificate => ({
    certified: false,
    reason,
    requestedError: error,
    forwardError,
    reverseError,
    twoSidedError: Math.max(forwardError, reverseError),
    maxNormalAngleDegrees,
    lockedVertexCount,
    sourceTriangleCount,
    reducedTriangleCount,
    subdivisions,
    bounds,
    digest,
  });

  if (
    !Number.isFinite(error) ||
    error < 0 ||
    vertexCount === 0 ||
    sourceTriangleCount === 0
  )
    return fail("invalid_input");

  if (reducedTriangleCount === 0 || reducedIndices.length % 3 !== 0)
    return fail("invalid_topology");

  const kept: Uint8Array = new Uint8Array(vertexCount);
  for (let i: number = 0; i < reducedVertices.length; ++i) {
    const v: number = reducedVertices[i]!;
    if (!Number.isInteger(v) || v < 0 || v >= vertexCount)
      return fail("invalid_topology");
    kept[v] = 1;
  }
  for (let v: number = 0; v < vertexCount && v < locked.length; ++v) {
    if (locked[v] && !kept[v]) return fail("locked_vertex_lost");
  }

  const reducedWorld: Int32Array = new Int32Array(reducedIndices.length);
  for (let i: number = 0; i < reducedIndices.length; ++i) {
    const slot: number = reducedIndices[i]!;
    if (!Number.isInteger(slot) || slot < 0 || slot >= reducedVertices.length)
      return fail("invalid_topology");
    reducedWorld[i] = reducedVertices[slot]!;
  }

  const sourceSurf: IPreparedSurface | null = prepareSurface(
    positions,
    Int32Array.from(sourceIndices),
  );
  const reducedSurf: IPreparedSurface | null = prepareSurface(
    positions,
    reducedWorld,
  );
  if (sourceSurf === null || reducedSurf === null)
    return fail("invalid_topology");

  const weights: Float64Array = new Float64Array(3);
  let subdivisions: number = 0;
  let maxNormalAngleDegrees: number = 0;
  let hintTarget: number = 0;

  const forward = certifyDirection(sourceSurf, reducedSurf);
  if (!forward.certified)
    return fail(
      "forward_uncertified",
      forward.bound,
      Infinity,
      maxNormalAngleDegrees,
      subdivisions,
    );

  hintTarget = 0;
  const reverse = certifyDirection(reducedSurf, sourceSurf);
  if (!reverse.certified)
    return fail(
      "reverse_uncertified",
      forward.bound,
      reverse.bound,
      maxNormalAngleDegrees,
      subdivisions,
    );

  const forwardError: number = forward.bound;
  const reverseError: number = reverse.bound;
  const twoSidedError: number = Math.max(forwardError, reverseError);
  return {
    certified: true,
    reason: "certified",
    requestedError: error,
    forwardError,
    reverseError,
    twoSidedError,
    maxNormalAngleDegrees,
    lockedVertexCount,
    sourceTriangleCount,
    reducedTriangleCount,
    subdivisions,
    bounds,
    digest,
  };

  function certifyDirection(
    fromSurf: IPreparedSurface,
    toSurf: IPreparedSurface,
  ): { readonly certified: boolean; readonly bound: number } {
    let worst: number = 0;
    for (let f: number = 0; f < fromSurf.count; ++f) {
      const f3: number = 3 * f;
      const va: number = 3 * fromSurf.verts[f3]!;
      const vb: number = 3 * fromSurf.verts[f3 + 1]!;
      const vc: number = 3 * fromSurf.verts[f3 + 2]!;
      const nx: number = fromSurf.normals[f3]!;
      const ny: number = fromSurf.normals[f3 + 1]!;
      const nz: number = fromSurf.normals[f3 + 2]!;
      const res = certifyTri(
        positions[va]!, positions[va + 1]!, positions[va + 2]!,
        positions[vb]!, positions[vb + 1]!, positions[vb + 2]!,
        positions[vc]!, positions[vc + 1]!, positions[vc + 2]!,
        nx, ny, nz,
        toSurf,
        0,
      );
      if (!res.certified) return { certified: false, bound: res.bound };
      if (res.bound > worst) worst = res.bound;
    }
    return { certified: true, bound: worst };
  }

  function certifyTri(
    ax: number, ay: number, az: number,
    bx: number, by: number, bz: number,
    cx: number, cy: number, cz: number,
    nx: number, ny: number, nz: number,
    toSurf: IPreparedSurface,
    depth: number,
  ): { readonly certified: boolean; readonly bound: number } {
    const aHit = nearestOnSurface(ax, ay, az, toSurf);
    const bHit = nearestOnSurface(bx, by, bz, toSurf);
    const cHit = nearestOnSurface(cx, cy, cz, toSurf);

    // Case 1: Single convex target triangle covers all three corners within error.
    let bestSingle: number = Infinity;
    let bestSingleTri: number = -1;
    const candidates: number[] = [aHit.tri];
    if (bHit.tri !== aHit.tri) candidates.push(bHit.tri);
    if (cHit.tri !== aHit.tri && cHit.tri !== bHit.tri) candidates.push(cHit.tri);

    for (let k: number = 0; k < candidates.length; ++k) {
      const t: number = candidates[k]!;
      const dA: number = t === aHit.tri ? aHit.dist : distPointToTri(ax, ay, az, toSurf, t);
      const dB: number = t === bHit.tri ? bHit.dist : distPointToTri(bx, by, bz, toSurf, t);
      const dC: number = t === cHit.tri ? cHit.dist : distPointToTri(cx, cy, cz, toSurf, t);
      const m: number = Math.max(dA, dB, dC) * OUTWARD_SCALE;
      if (m < bestSingle) {
        bestSingle = m;
        bestSingleTri = t;
      }
    }
    if (bestSingle <= error) {
      recordNormalDeviation(nx, ny, nz, toSurf, bestSingleTri);
      return { certified: true, bound: bestSingle };
    }

    // Case 2: Exact coplanar union coverage via convex polygon subtraction (zero subdivisions on proved flat interiors).
    if (
      aHit.dist <= 1e-11 &&
      bHit.dist <= 1e-11 &&
      cHit.dist <= 1e-11
    ) {
      const coplanarBound: number = measureCoplanarUnionBound(
        ax, ay, az, bx, by, bz, cx, cy, cz, nx, ny, nz, toSurf,
      );
      if (Number.isFinite(coplanarBound)) {
        const flatBound: number =
          Math.max(aHit.dist, bHit.dist, cHit.dist, coplanarBound) * OUTWARD_SCALE;
        if (flatBound <= error) return { certified: true, bound: flatBound };
      }
    }

    // Case 3: Two coplanar target triangles sharing an edge form a convex quad covering all 3 corners.
    if (candidates.length === 2) {
      const t0: number = candidates[0]!;
      const t1: number = candidates[1]!;
      const quadBound: number = Math.max(aHit.dist, bHit.dist, cHit.dist) * OUTWARD_SCALE;
      if (quadBound <= error && isConvexCoplanarPair(toSurf, t0, t1)) {
        recordNormalDeviation(nx, ny, nz, toSurf, t0);
        recordNormalDeviation(nx, ny, nz, toSurf, t1);
        return { certified: true, bound: quadBound };
      }
    }

    // Case 3: Universal exact triangle bound: every interior point is within (2/3)*L of a corner.
    const lab: number = Math.hypot(bx - ax, by - ay, bz - az);
    const lbc: number = Math.hypot(cx - bx, cy - by, cz - bz);
    const lca: number = Math.hypot(ax - cx, ay - cy, az - cz);
    const maxEdge: number = Math.max(lab, lbc, lca);
    const cornerMax: number = Math.max(aHit.dist, bHit.dist, cHit.dist);
    const lipBound: number = (cornerMax + (2 / 3) * maxEdge) * OUTWARD_SCALE;
    if (lipBound <= error) {
      for (let k: number = 0; k < candidates.length; ++k)
        recordNormalDeviation(nx, ny, nz, toSurf, candidates[k]!);
      return { certified: true, bound: lipBound };
    }

    if (depth >= MAX_SUBDIV_DEPTH) {
      return { certified: false, bound: Math.min(bestSingle, lipBound) };
    }

    // Subdivide 1-to-4 at edge midpoints.
    ++subdivisions;
    const mabX: number = 0.5 * (ax + bx), mabY: number = 0.5 * (ay + by), mabZ: number = 0.5 * (az + bz);
    const mbcX: number = 0.5 * (bx + cx), mbcY: number = 0.5 * (by + cy), mbcZ: number = 0.5 * (bz + cz);
    const mcaX: number = 0.5 * (cx + ax), mcaY: number = 0.5 * (cy + ay), mcaZ: number = 0.5 * (cz + az);

    const subs: readonly (readonly [
      number, number, number,
      number, number, number,
      number, number, number,
    ])[] = [
      [ax, ay, az, mabX, mabY, mabZ, mcaX, mcaY, mcaZ],
      [mabX, mabY, mabZ, bx, by, bz, mbcX, mbcY, mbcZ],
      [mcaX, mcaY, mcaZ, mbcX, mbcY, mbcZ, cx, cy, cz],
      [mabX, mabY, mabZ, mbcX, mbcY, mbcZ, mcaX, mcaY, mcaZ],
    ];
    let worstSub: number = 0;
    for (let s: number = 0; s < 4; ++s) {
      const sub = subs[s]!;
      const r = certifyTri(
        sub[0], sub[1], sub[2],
        sub[3], sub[4], sub[5],
        sub[6], sub[7], sub[8],
        nx, ny, nz,
        toSurf,
        depth + 1,
      );
      if (!r.certified) return r;
      if (r.bound > worstSub) worstSub = r.bound;
    }
    return { certified: true, bound: worstSub };
  }

  function recordNormalDeviation(
    nx: number,
    ny: number,
    nz: number,
    toSurf: IPreparedSurface,
    tri: number,
  ): void {
    const t3: number = 3 * tri;
    const dot: number =
      nx * toSurf.normals[t3]! +
      ny * toSurf.normals[t3 + 1]! +
      nz * toSurf.normals[t3 + 2]!;
    if (dot >= 1) return;
    const clamped: number = dot < -1 ? -1 : dot;
    const deg: number = Math.acos(clamped) * RAD2DEG * OUTWARD_SCALE;
    if (deg > maxNormalAngleDegrees) maxNormalAngleDegrees = deg;
  }

  function distPointToTri(
    px: number,
    py: number,
    pz: number,
    surf: IPreparedSurface,
    tri: number,
  ): number {
    const t3: number = 3 * tri;
    const a3: number = 3 * surf.verts[t3]!;
    const b3: number = 3 * surf.verts[t3 + 1]!;
    const c3: number = 3 * surf.verts[t3 + 2]!;
    const sq: number = closestPointOnTriangle(
      px, py, pz,
      positions[a3]!, positions[a3 + 1]!, positions[a3 + 2]!,
      positions[b3]!, positions[b3 + 1]!, positions[b3 + 2]!,
      positions[c3]!, positions[c3 + 1]!, positions[c3 + 2]!,
      weights,
    );
    return sq <= 0 ? 0 : Math.sqrt(sq);
  }

  function nearestOnSurface(
    px: number,
    py: number,
    pz: number,
    surf: IPreparedSurface,
  ): { readonly tri: number; readonly dist: number } {
    let bestTri: number = hintTarget < surf.count ? hintTarget : 0;
    let bestSq: number = distSqPointToTri(px, py, pz, surf, bestTri);
    if (bestSq === 0) return { tri: bestTri, dist: 0 };
    const aabb: Float64Array = surf.aabb;
    for (let t: number = 0; t < surf.count; ++t) {
      if (t === bestTri) continue;
      const b6: number = 6 * t;
      const dx: number =
        px < aabb[b6]! ? aabb[b6]! - px : px > aabb[b6 + 3]! ? px - aabb[b6 + 3]! : 0;
      const dy: number =
        py < aabb[b6 + 1]! ? aabb[b6 + 1]! - py : py > aabb[b6 + 4]! ? py - aabb[b6 + 4]! : 0;
      const dz: number =
        pz < aabb[b6 + 2]! ? aabb[b6 + 2]! - pz : pz > aabb[b6 + 5]! ? pz - aabb[b6 + 5]! : 0;
      if (dx * dx + dy * dy + dz * dz >= bestSq) continue;
      const sq: number = distSqPointToTri(px, py, pz, surf, t);
      if (sq < bestSq) {
        bestSq = sq;
        bestTri = t;
        if (bestSq === 0) break;
      }
    }
    hintTarget = bestTri;
    return { tri: bestTri, dist: bestSq <= 0 ? 0 : Math.sqrt(bestSq) };
  }

  function distSqPointToTri(
    px: number,
    py: number,
    pz: number,
    surf: IPreparedSurface,
    tri: number,
  ): number {
    const t3: number = 3 * tri;
    const a3: number = 3 * surf.verts[t3]!;
    const b3: number = 3 * surf.verts[t3 + 1]!;
    const c3: number = 3 * surf.verts[t3 + 2]!;
    return closestPointOnTriangle(
      px, py, pz,
      positions[a3]!, positions[a3 + 1]!, positions[a3 + 2]!,
      positions[b3]!, positions[b3 + 1]!, positions[b3 + 2]!,
      positions[c3]!, positions[c3 + 1]!, positions[c3 + 2]!,
      weights,
    );
  }

  /**
   * Prove exact planar coverage of triangle ABC by the set union of coplanar target
   * triangles via convex polygon subtraction. Overlapping or duplicate triangles cannot
   * double-count an uncovered hole; fails closed (`Infinity`) if any hole remains or
   * the residual polygon count exceeds the cap.
   */
  function measureCoplanarUnionBound(
    ax: number, ay: number, az: number,
    bx: number, by: number, bz: number,
    cx: number, cy: number, cz: number,
    nx: number, ny: number, nz: number,
    surf: IPreparedSurface,
  ): number {
    const absX: number = Math.abs(nx);
    const absY: number = Math.abs(ny);
    const absZ: number = Math.abs(nz);
    const uAxis: number = absX >= absY && absX >= absZ ? 1 : 0;
    const vAxis: number = absZ >= absX && absZ >= absY ? 1 : 2;
    const proj = (x: number, y: number, z: number): readonly [number, number] => [
      uAxis === 0 ? x : y,
      vAxis === 1 ? y : z,
    ];
    const [aU, aV] = proj(ax, ay, az);
    let [bU, bV] = proj(bx, by, bz);
    let [cU, cV] = proj(cx, cy, cz);
    const signed2: number = (bU - aU) * (cV - aV) - (bV - aV) * (cU - aU);
    if (Math.abs(signed2) <= 1e-18) return Infinity;
    if (signed2 < 0) {
      const tu: number = bU;
      const tv: number = bV;
      bU = cU;
      bV = cV;
      cU = tu;
      cV = tv;
    }
    const planeD: number = nx * ax + ny * ay + nz * az;
    const pad: number = 1e-11;
    const minX: number = Math.min(ax, bx, cx) - pad;
    const minY: number = Math.min(ay, by, cy) - pad;
    const minZ: number = Math.min(az, bz, cz) - pad;
    const maxX: number = Math.max(ax, bx, cx) + pad;
    const maxY: number = Math.max(ay, by, cy) + pad;
    const maxZ: number = Math.max(az, bz, cz) + pad;

    const aabb: Float64Array = surf.aabb;
    const sliverLimit: number = Math.min(1e-12, error);
    let remaining: (readonly [number, number])[][] = [
      [[aU, aV], [bU, bV], [cU, cV]],
    ];
    let maxPlaneDist: number = 0;
    let maxSliverRadius: number = 0;

    for (let t: number = 0; t < surf.count && remaining.length > 0; ++t) {
      const b6: number = 6 * t;
      if (
        aabb[b6 + 3]! < minX || aabb[b6]! > maxX ||
        aabb[b6 + 4]! < minY || aabb[b6 + 1]! > maxY ||
        aabb[b6 + 5]! < minZ || aabb[b6 + 2]! > maxZ
      )
        continue;
      const t3: number = 3 * t;
      if (
        nx * surf.normals[t3]! +
          ny * surf.normals[t3 + 1]! +
          nz * surf.normals[t3 + 2]! <
        COPLANAR_DOT
      )
        continue;
      const p0: number = 3 * surf.verts[t3]!;
      const p1: number = 3 * surf.verts[t3 + 1]!;
      const p2: number = 3 * surf.verts[t3 + 2]!;
      const d0: number = Math.abs(nx * positions[p0]! + ny * positions[p0 + 1]! + nz * positions[p0 + 2]! - planeD);
      const d1: number = Math.abs(nx * positions[p1]! + ny * positions[p1 + 1]! + nz * positions[p1 + 2]! - planeD);
      const d2: number = Math.abs(nx * positions[p2]! + ny * positions[p2 + 1]! + nz * positions[p2 + 2]! - planeD);
      const triPlaneDist: number = Math.max(d0, d1, d2);
      if (triPlaneDist > pad) continue;

      const tA = proj(positions[p0]!, positions[p0 + 1]!, positions[p0 + 2]!);
      let tB = proj(positions[p1]!, positions[p1 + 1]!, positions[p1 + 2]!);
      let tC = proj(positions[p2]!, positions[p2 + 1]!, positions[p2 + 2]!);
      const triOrient: number = (tB[0] - tA[0]) * (tC[1] - tA[1]) - (tB[1] - tA[1]) * (tC[0] - tA[0]);
      if (Math.abs(triOrient) <= 1e-18) continue;
      if (triOrient < 0) {
        const tmp = tB;
        tB = tC;
        tC = tmp;
      }
      const triRing: readonly [
        readonly [number, number],
        readonly [number, number],
        readonly [number, number],
      ] = [tA, tB, tC];

      const nextRemaining: (readonly [number, number])[][] = [];
      let contributed: boolean = false;
      for (let r: number = 0; r < remaining.length; ++r) {
        let inside: (readonly [number, number])[] = remaining[r]!;
        const outsideParts: (readonly [number, number])[][] = [];
        for (let e: number = 0; e < 3 && inside.length >= 3; ++e) {
          const e1 = triRing[e]!;
          const e2 = triRing[(e + 1) % 3]!;
          // Reversed edge retains the portion strictly outside triangle `t`.
          const outside = clipPolygonHalfPlane(inside, e2[0], e2[1], e1[0], e1[1]);
          if (outside.length >= 3) outsideParts.push(outside);
          inside = clipPolygonHalfPlane(inside, e1[0], e1[1], e2[0], e2[1]);
        }
        if (inside.length < 3 || polygonArea2(inside) <= 1e-18) {
          nextRemaining.push(remaining[r]!);
          continue;
        }
        contributed = true;
        for (let o: number = 0; o < outsideParts.length; ++o) {
          const piece = outsideParts[o]!;
          const area2: number = polygonArea2(piece);
          if (area2 === 0) continue;
          const perim: number = polygonPerimeter(piece);
          // Every point in a convex polygon lies within inradius <= area2 / perimeter of its boundary.
          const inradiusBound: number = perim > 0 ? area2 / perim : Infinity;
          if (inradiusBound <= sliverLimit) {
            if (inradiusBound > maxSliverRadius) maxSliverRadius = inradiusBound;
          } else {
            nextRemaining.push(piece);
          }
        }
        if (nextRemaining.length > 256) return Infinity;
      }
      if (contributed) {
        if (triPlaneDist > maxPlaneDist) maxPlaneDist = triPlaneDist;
        recordNormalDeviation(nx, ny, nz, surf, t);
      }
      remaining = nextRemaining;
    }

    if (remaining.length > 0) return Infinity;
    return maxPlaneDist + maxSliverRadius;
  }

  function isConvexCoplanarPair(
    surf: IPreparedSurface,
    t0: number,
    t1: number,
  ): boolean {
    const n0x: number = surf.normals[3 * t0]!;
    const n0y: number = surf.normals[3 * t0 + 1]!;
    const n0z: number = surf.normals[3 * t0 + 2]!;
    const n1x: number = surf.normals[3 * t1]!;
    const n1y: number = surf.normals[3 * t1 + 1]!;
    const n1z: number = surf.normals[3 * t1 + 2]!;
    if (n0x * n1x + n0y * n1y + n0z * n1z < COPLANAR_DOT) return false;
    const v0 = [surf.verts[3 * t0]!, surf.verts[3 * t0 + 1]!, surf.verts[3 * t0 + 2]!];
    const v1 = [surf.verts[3 * t1]!, surf.verts[3 * t1 + 1]!, surf.verts[3 * t1 + 2]!];
    const shared: number[] = [];
    let opp0: number = -1;
    for (let i: number = 0; i < 3; ++i) {
      if (v1.includes(v0[i]!)) shared.push(v0[i]!);
      else opp0 = v0[i]!;
    }
    if (shared.length !== 2 || opp0 < 0) return false;
    let opp1: number = -1;
    for (let i: number = 0; i < 3; ++i) {
      if (!shared.includes(v1[i]!)) opp1 = v1[i]!;
    }
    if (opp1 < 0) return false;
    // Order the quad perimeter (opp0 -> p -> opp1 -> q) using t0's winding.
    const idxOpp0: number = v0.indexOf(opp0);
    const p: number = v0[(idxOpp0 + 1) % 3]!;
    const q: number = v0[(idxOpp0 + 2) % 3]!;
    const ring: readonly [number, number, number, number] = [opp0, p, opp1, q];
    for (let i: number = 0; i < 4; ++i) {
      const a3: number = 3 * ring[i]!;
      const b3: number = 3 * ring[(i + 1) % 4]!;
      const c3: number = 3 * ring[(i + 2) % 4]!;
      const e1x: number = positions[b3]! - positions[a3]!;
      const e1y: number = positions[b3 + 1]! - positions[a3 + 1]!;
      const e1z: number = positions[b3 + 2]! - positions[a3 + 2]!;
      const e2x: number = positions[c3]! - positions[b3]!;
      const e2y: number = positions[c3 + 1]! - positions[b3 + 1]!;
      const e2z: number = positions[c3 + 2]! - positions[b3 + 2]!;
      const cx: number = e1y * e2z - e1z * e2y;
      const cy: number = e1z * e2x - e1x * e2z;
      const cz: number = e1x * e2y - e1y * e2x;
      if (cx * n0x + cy * n0y + cz * n0z < -1e-12) return false;
    }
    return true;
  }
}

function polygonArea2(poly: readonly (readonly [number, number])[]): number {
  if (poly.length < 3) return 0;
  let area2: number = 0;
  const [x0, y0] = poly[0]!;
  for (let i: number = 1; i + 1 < poly.length; ++i) {
    const [x1, y1] = poly[i]!;
    const [x2, y2] = poly[i + 1]!;
    area2 += (x1 - x0) * (y2 - y0) - (y1 - y0) * (x2 - x0);
  }
  return Math.abs(area2);
}

function polygonPerimeter(poly: readonly (readonly [number, number])[]): number {
  let perim: number = 0;
  const n: number = poly.length;
  for (let i: number = 0; i < n; ++i) {
    const a = poly[i]!;
    const b = poly[(i + 1) % n]!;
    perim += Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
  return perim;
}

function clipPolygonHalfPlane(
  poly: readonly (readonly [number, number])[],
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): (readonly [number, number])[] {
  const ex: number = x2 - x1;
  const ey: number = y2 - y1;
  const eps: number = -1e-12 * Math.hypot(ex, ey);
  const out: (readonly [number, number])[] = [];
  const n: number = poly.length;
  for (let i: number = 0; i < n; ++i) {
    const a = poly[i]!;
    const b = poly[(i + 1) % n]!;
    const da: number = ex * (a[1] - y1) - ey * (a[0] - x1);
    const db: number = ex * (b[1] - y1) - ey * (b[0] - x1);
    const inA: boolean = da >= eps;
    const inB: boolean = db >= eps;
    if (inA && inB) {
      out.push(b);
    } else if (inA && !inB) {
      const denom: number = da - db;
      if (denom !== 0) {
        const t: number = da / denom;
        out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
      }
    } else if (!inA && inB) {
      const denom: number = da - db;
      if (denom !== 0) {
        const t: number = da / denom;
        out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
      }
      out.push(b);
    }
  }
  return out;
}

function prepareSurface(
  positions: ArrayLike<number>,
  verts: Int32Array,
): IPreparedSurface | null {
  const count: number = Math.floor(verts.length / 3);
  const aabb: Float64Array = new Float64Array(6 * count);
  const normals: Float64Array = new Float64Array(3 * count);
  for (let f: number = 0; f < count; ++f) {
    const f3: number = 3 * f;
    const a3: number = 3 * verts[f3]!;
    const b3: number = 3 * verts[f3 + 1]!;
    const c3: number = 3 * verts[f3 + 2]!;
    const ax: number = positions[a3]!, ay: number = positions[a3 + 1]!, az: number = positions[a3 + 2]!;
    const bx: number = positions[b3]!, by: number = positions[b3 + 1]!, bz: number = positions[b3 + 2]!;
    const cx: number = positions[c3]!, cy: number = positions[c3 + 1]!, cz: number = positions[c3 + 2]!;
    const b6: number = 6 * f;
    aabb[b6] = Math.min(ax, bx, cx);
    aabb[b6 + 1] = Math.min(ay, by, cy);
    aabb[b6 + 2] = Math.min(az, bz, cz);
    aabb[b6 + 3] = Math.max(ax, bx, cx);
    aabb[b6 + 4] = Math.max(ay, by, cy);
    aabb[b6 + 5] = Math.max(az, bz, cz);
    const e1x: number = bx - ax, e1y: number = by - ay, e1z: number = bz - az;
    const e2x: number = cx - ax, e2y: number = cy - ay, e2z: number = cz - az;
    const nx: number = e1y * e2z - e1z * e2y;
    const ny: number = e1z * e2x - e1x * e2z;
    const nz: number = e1x * e2y - e1y * e2x;
    const len: number = Math.hypot(nx, ny, nz);
    if (!Number.isFinite(len) || len === 0) return null;
    normals[f3] = nx / len;
    normals[f3 + 1] = ny / len;
    normals[f3 + 2] = nz / len;
  }
  return { count, verts, aabb, normals };
}

function computeBounds(
  positions: ArrayLike<number>,
  vertexCount: number,
): IReducedMeshCertificate["bounds"] {
  if (vertexCount <= 0) {
    const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    return { min: zero, max: zero, sphere: { center: zero, radius: 0 } };
  }
  let minX: number = Infinity, minY: number = Infinity, minZ: number = Infinity;
  let maxX: number = -Infinity, maxY: number = -Infinity, maxZ: number = -Infinity;
  for (let v: number = 0; v < vertexCount; ++v) {
    const x: number = positions[3 * v]!;
    const y: number = positions[3 * v + 1]!;
    const z: number = positions[3 * v + 2]!;
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (z < minZ) minZ = z;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
    if (z > maxZ) maxZ = z;
  }
  const cx: number = 0.5 * (minX + maxX);
  const cy: number = 0.5 * (minY + maxY);
  const cz: number = 0.5 * (minZ + maxZ);
  let radiusSq: number = 0;
  for (let v: number = 0; v < vertexCount; ++v) {
    const dx: number = positions[3 * v]! - cx;
    const dy: number = positions[3 * v + 1]! - cy;
    const dz: number = positions[3 * v + 2]! - cz;
    const sq: number = dx * dx + dy * dy + dz * dz;
    if (sq > radiusSq) radiusSq = sq;
  }
  return {
    min: { x: minX, y: minY, z: minZ },
    max: { x: maxX, y: maxY, z: maxZ },
    sphere: {
      center: { x: cx, y: cy, z: cz },
      radius: Math.sqrt(radiusSq) * OUTWARD_SCALE,
    },
  };
}
