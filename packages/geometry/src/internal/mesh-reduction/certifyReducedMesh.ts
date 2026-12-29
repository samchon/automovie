import { acosBinary64 } from "../binary64/binary64Operations/acosBinary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { buildFastWindingBvh } from "../fast-winding/buildFastWindingBvh";
import { fillFastWindingBounds } from "../fast-winding/fillFastWindingBounds";
import { closestPointOnTriangle } from "../triangle-geometry/closestPointOnTriangle";
import type { IReducedMeshCertificate } from "./IReducedMeshCertificate";
import { measureReductionBounds } from "./measureReductionBounds";

const OUTWARD_SCALE: number = 1 + 4 * Number.EPSILON;
const COPLANAR_DOT: number = 1 - 1e-12;
const MAX_SUBDIV_DEPTH: number = 5;
const RAD2DEG: number = 180 / Math.PI;

export interface ICertifyReducedMeshObserver {
  readonly onTreeBuild?: (
    side: "source" | "reduced",
    triCount: number,
    nodeCount: number,
  ) => void;
  readonly onNodeVisit?: (side: "source" | "reduced") => void;
  readonly onPrimitiveTest?: (side: "source" | "reduced") => void;
}

export interface IPreparedReductionSource {
  readonly bounds: IReducedMeshCertificate["bounds"];
  readonly surface: IPreparedSurface | null;
}

interface IPreparedSurface {
  readonly side: "source" | "reduced";
  readonly count: number;
  readonly verts: Int32Array;
  readonly aabb: Float64Array;
  readonly normals: Float64Array;
  index?: ReturnType<typeof buildIndex>;
}

/**
 * Prepare source surface bounds, per-triangle AABBs, normals, and lazy BVH slot
 * once so repeated or retry certifications against the same source reuse them.
 */
export function prepareReductionSource(
  positions: ArrayLike<number>,
  sourceIndices: ArrayLike<number>,
): IPreparedReductionSource {
  const vertexCount: number = Math.floor(positions.length / 3);
  const bounds = measureReductionBounds(positions, vertexCount);
  const sourceTriangleCount: number = Math.floor(sourceIndices.length / 3);
  if (vertexCount <= 0 || sourceTriangleCount <= 0) {
    return { bounds, surface: null };
  }
  const verts: Int32Array =
    sourceIndices instanceof Int32Array
      ? sourceIndices
      : Int32Array.from(sourceIndices);
  return { bounds, surface: prepareSurface(positions, verts, "source") };
}

/** A hint can certify a point on its own. Only a miss needs the target hierarchy. */
function searchIndex(
  surface: IPreparedSurface,
  observe?: ICertifyReducedMeshObserver,
) {
  const cached = surface.index;
  if (cached) return cached;
  const index = buildIndex(surface, observe);
  surface.index = index;
  return index;
}

function buildIndex(
  { side, count, aabb }: IPreparedSurface,
  observe?: ICertifyReducedMeshObserver,
) {
  const tree = buildFastWindingBvh(count, aabb);
  const bounds = new Float64Array(6 * tree.nodeCount);
  fillFastWindingBounds(tree, aabb, bounds);
  observe?.onTreeBuild?.(side, count, tree.nodeCount);
  // The shared builder caps midpoint levels and halves the remaining ranges.
  return { tree, bounds, pending: new Int32Array(64) };
}

function boxDistanceSquared(
  boxes: Float64Array, index: number, x: number, y: number, z: number,
): number {
  const i = 6 * index;
  const dx = x < boxes[i]! ? boxes[i]! - x : x > boxes[i + 3]! ? x - boxes[i + 3]! : 0;
  const dy = y < boxes[i + 1]! ? boxes[i + 1]! - y : y > boxes[i + 4]! ? y - boxes[i + 4]! : 0;
  const dz = z < boxes[i + 2]! ? boxes[i + 2]! - z : z > boxes[i + 5]! ? z - boxes[i + 5]! : 0;
  return dx * dx + dy * dy + dz * dz;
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
  preparedSource?: IPreparedReductionSource,
  observe?: ICertifyReducedMeshObserver,
): IReducedMeshCertificate {
  const vertexCount: number = Math.floor(positions.length / 3);
  const sourceTriangleCount: number = Math.floor(sourceIndices.length / 3);
  const reducedTriangleCount: number = Math.floor(reducedIndices.length / 3);
  const bounds =
    preparedSource?.bounds ?? measureReductionBounds(positions, vertexCount);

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

  if (error >= 0 && error < Infinity && vertexCount > 0 && sourceTriangleCount > 0) {
    // Admissible non-negative tolerance and non-empty source surface.
  } else {
    return fail("invalid_input");
  }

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

  const sourceSurf: IPreparedSurface | null =
    preparedSource !== undefined
      ? preparedSource.surface
      : prepareSurface(
          positions,
          sourceIndices instanceof Int32Array
            ? sourceIndices
            : Int32Array.from(sourceIndices),
          "source",
        );
  const reducedSurf: IPreparedSurface | null = prepareSurface(
    positions,
    reducedWorld,
    "reduced",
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
      aHit.dist <= error &&
      bHit.dist <= error &&
      cHit.dist <= error
    ) {
      const coplanarBound: number = measureCoplanarUnionBound(
        ax, ay, az, bx, by, bz, cx, cy, cz, nx, ny, nz, toSurf,
      );
      if (coplanarBound < Infinity) {
        const flatBound: number =
          Math.max(aHit.dist, bHit.dist, cHit.dist, coplanarBound) * OUTWARD_SCALE;
        if (flatBound <= error) return { certified: true, bound: flatBound };
      }
    }

    // Case 3: Universal exact triangle bound: every interior point is within (2/3)*L of a corner.
    const lab: number = hypotBinary64(bx - ax, by - ay, bz - az);
    const lbc: number = hypotBinary64(cx - bx, cy - by, cz - bz);
    const lca: number = hypotBinary64(ax - cx, ay - cy, az - cz);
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
    const deg: number = acosBinary64(clamped) * RAD2DEG * OUTWARD_SCALE;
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
    if (surf.index === undefined && bestTri + 1 < surf.count) {
      const nextTri: number = bestTri + 1;
      if (distSqPointToTri(px, py, pz, surf, nextTri) === 0) {
        hintTarget = nextTri;
        return { tri: nextTri, dist: 0 };
      }
    }
    const hint = bestTri;
    const index = searchIndex(surf, observe);
    const { tree, bounds, pending } = index;
    const onNodeVisit = observe?.onNodeVisit;
    const onPrimitiveTest = observe?.onPrimitiveTest;
    const side = surf.side;
    let size = 1;
    pending[0] = 0;
    while (size) {
      const node = pending[--size]!;
      if (onNodeVisit !== undefined) onNodeVisit(side);
      // Min/max select existing endpoints. The same monotone squared box bound
      // is used at leaves and branches. Keep ties for original ordinal order.
      if (boxDistanceSquared(bounds, node, px, py, pz) > bestSq * OUTWARD_SCALE) continue;
      const count = tree.count[node]!;
      if (count === 0) {
        const left = tree.left[node]!, right = tree.right[node]!;
        const a = boxDistanceSquared(bounds, left, px, py, pz);
        const b = boxDistanceSquared(bounds, right, px, py, pz);
        if (a < b) {
          if (b <= bestSq * OUTWARD_SCALE) pending[size++] = right;
          pending[size++] = left;
        } else {
          if (a <= bestSq * OUTWARD_SCALE) pending[size++] = left;
          pending[size++] = right;
        }
        continue;
      }
      const start = tree.start[node]!;
      for (let i = start; i < start + count; ++i) {
        const t = tree.order[i]!;
        if (t === hint) continue;
        const earlier = bestTri !== hint && t < bestTri;
        const bound = boxDistanceSquared(surf.aabb, t, px, py, pz);
        if (bound > bestSq || (bound === bestSq && !earlier)) continue;
        if (onPrimitiveTest !== undefined) onPrimitiveTest(side);
        const sq = distSqPointToTri(px, py, pz, surf, t);
        if (sq < bestSq || (sq === bestSq && earlier)) {
          bestSq = sq;
          bestTri = t;
        }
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
    const drop: number =
      absX >= absY && absX >= absZ ? 0 : absY >= absZ ? 1 : 2;
    const maxN: number = drop === 0 ? absX : drop === 1 ? absY : absZ;
    if (maxN <= 0) return Infinity;
    const uAxis: number = drop === 0 ? 1 : 0;
    const vAxis: number = drop === 2 ? 1 : 2;
    const nu: number = uAxis === 0 ? nx : ny;
    const nv: number = vAxis === 1 ? ny : nz;
    const planeSlope: number = hypotBinary64(nu, nv) / maxN;
    // Translate into triangle-local coordinates centered at A to avoid cancellation on offset meshes.
    const projLocal = (x: number, y: number, z: number): readonly [number, number] => {
      const dx: number = x - ax;
      const dy: number = y - ay;
      const dz: number = z - az;
      return [uAxis === 0 ? dx : dy, vAxis === 1 ? dy : dz];
    };
    const [aU, aV] = [0, 0] as const;
    let [bU, bV] = projLocal(bx, by, bz);
    let [cU, cV] = projLocal(cx, cy, cz);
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
    const planePad: number = Math.min(1e-11, error * maxN);
    const aabbPad: number = Math.max(1e-11, error);
    const minX: number = Math.min(ax, bx, cx) - aabbPad;
    const minY: number = Math.min(ay, by, cy) - aabbPad;
    const minZ: number = Math.min(az, bz, cz) - aabbPad;
    const maxX: number = Math.max(ax, bx, cx) + aabbPad;
    const maxY: number = Math.max(ay, by, cy) + aabbPad;
    const maxZ: number = Math.max(az, bz, cz) + aabbPad;

    const aabb: Float64Array = surf.aabb;
    const sliverLimit: number = Math.min(1e-12, error);
    let remaining: (readonly [number, number])[][] = [
      [[aU, aV], [bU, bV], [cU, cV]],
    ];
    let maxEuclideanOffset: number = 0;

    const { tree, bounds, pending } = searchIndex(surf, observe);
    const onNodeVisit = observe?.onNodeVisit;
    const onPrimitiveTest = observe?.onPrimitiveTest;
    const side = surf.side;
    const candidates: number[] = [];
    let size = 1;
    pending[0] = 0;
    while (size) {
      const node = pending[--size]!;
      if (onNodeVisit !== undefined) onNodeVisit(side);
      const offset = 6 * node;
      if (bounds[offset + 3]! < minX || bounds[offset]! > maxX ||
          bounds[offset + 4]! < minY || bounds[offset + 1]! > maxY ||
          bounds[offset + 5]! < minZ || bounds[offset + 2]! > maxZ) continue;
      const count = tree.count[node]!;
      if (!count) {
        pending[size++] = tree.left[node]!;
        pending[size++] = tree.right[node]!;
        continue;
      }
      const start = tree.start[node]!;
      for (let i = start; i < start + count; ++i) {
        const t = tree.order[i]!;
        const b6 = 6 * t;
        if (aabb[b6 + 3]! < minX || aabb[b6]! > maxX ||
            aabb[b6 + 4]! < minY || aabb[b6 + 1]! > maxY ||
            aabb[b6 + 5]! < minZ || aabb[b6 + 2]! > maxZ) continue;
        if (onPrimitiveTest !== undefined) onPrimitiveTest(side);
        candidates.push(t);
      }
    }
    // Subtraction order controls the intermediate polygon count and normal witnesses.
    candidates.sort((a, b) => a - b);
    for (const t of candidates) {
      if (remaining.length === 0) break;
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
      const d0: number = Math.abs(
        nx * (positions[p0]! - ax) + ny * (positions[p0 + 1]! - ay) + nz * (positions[p0 + 2]! - az),
      );
      const d1: number = Math.abs(
        nx * (positions[p1]! - ax) + ny * (positions[p1 + 1]! - ay) + nz * (positions[p1 + 2]! - az),
      );
      const d2: number = Math.abs(
        nx * (positions[p2]! - ax) + ny * (positions[p2 + 1]! - ay) + nz * (positions[p2 + 2]! - az),
      );
      const triPlaneDist: number = Math.max(d0, d1, d2);
      if (triPlaneDist > planePad) continue;
      // Vertical 3D Euclidean offset between points sharing projected (u, v) is |n . (q - p)| / |n_w|.
      const triOffset3D: number = (triPlaneDist / maxN) * OUTWARD_SCALE;
      if (triOffset3D > error) continue;

      const tA = projLocal(positions[p0]!, positions[p0 + 1]!, positions[p0 + 2]!);
      let tB = projLocal(positions[p1]!, positions[p1 + 1]!, positions[p1 + 2]!);
      let tC = projLocal(positions[p2]!, positions[p2 + 1]!, positions[p2 + 2]!);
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
          if (polygonArea2(piece) === 0) continue;
          // By convexity of `piece` and `triRing`, sup_{p in piece} dist(p, triRing) <= max_{v in piece} dist(v, triRing).
          // Combine orthogonal horizontal (u, v) displacement `d` with exact vertical slope + plane offset along dropped axis `w`.
          const maxVertDist2D: number = maxPolygonDistToTri2D(piece, triRing);
          if (maxVertDist2D <= sliverLimit) {
            const totalOffset: number =
              hypotBinary64(maxVertDist2D, maxVertDist2D * planeSlope + triOffset3D) * OUTWARD_SCALE;
            if (totalOffset <= error) {
              if (totalOffset > maxEuclideanOffset) maxEuclideanOffset = totalOffset;
              continue;
            }
          }
          nextRemaining.push(piece);
        }
        if (nextRemaining.length > 256) return Infinity;
      }
      if (contributed) {
        if (triOffset3D > maxEuclideanOffset) maxEuclideanOffset = triOffset3D;
        recordNormalDeviation(nx, ny, nz, surf, t);
      }
      remaining = nextRemaining;
    }

    if (remaining.length > 0) return Infinity;
    return maxEuclideanOffset;
  }
}

function maxPolygonDistToTri2D(
  poly: readonly (readonly [number, number])[],
  tri: readonly [
    readonly [number, number],
    readonly [number, number],
    readonly [number, number],
  ],
): number {
  let worst: number = 0;
  for (let i: number = 0; i < poly.length; ++i) {
    const [px, py] = poly[i]!;
    const d: number = distPointToTri2D(px, py, tri);
    if (d > worst) worst = d;
  }
  return worst;
}

function distPointToTri2D(
  px: number,
  py: number,
  tri: readonly [
    readonly [number, number],
    readonly [number, number],
    readonly [number, number],
  ],
): number {
  let inside: boolean = true;
  let bestSq: number = Infinity;
  for (let e: number = 0; e < 3; ++e) {
    const [ax, ay] = tri[e]!;
    const [bx, by] = tri[(e + 1) % 3]!;
    const ex: number = bx - ax;
    const ey: number = by - ay;
    if (ex * (py - ay) - ey * (px - ax) < 0) inside = false;
    const lenSq: number = ex * ex + ey * ey;
    const t: number =
      lenSq > 0 ? Math.max(0, Math.min(1, ((px - ax) * ex + (py - ay) * ey) / lenSq)) : 0;
    const dx: number = px - (ax + t * ex);
    const dy: number = py - (ay + t * ey);
    const sq: number = dx * dx + dy * dy;
    if (sq < bestSq) bestSq = sq;
  }
  return inside ? 0 : Math.sqrt(bestSq);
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

function clipPolygonHalfPlane(
  poly: readonly (readonly [number, number])[],
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): (readonly [number, number])[] {
  const ex: number = x2 - x1;
  const ey: number = y2 - y1;
  const out: (readonly [number, number])[] = [];
  const n: number = poly.length;
  for (let i: number = 0; i < n; ++i) {
    const a = poly[i]!;
    const b = poly[(i + 1) % n]!;
    const da: number = ex * (a[1] - y1) - ey * (a[0] - x1);
    const db: number = ex * (b[1] - y1) - ey * (b[0] - x1);
    const inA: boolean = da >= 0;
    const inB: boolean = db >= 0;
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
  side: "source" | "reduced",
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
    const len: number = hypotBinary64(nx, ny, nz);
    // Cross-product norm can overflow to Infinity on huge coordinates.
    if (len > 0 && len < Infinity) {
      normals[f3] = nx / len;
      normals[f3 + 1] = ny / len;
      normals[f3 + 2] = nz / len;
    } else {
      return null;
    }
  }
  return { side, count, verts, aabb, normals };
}
