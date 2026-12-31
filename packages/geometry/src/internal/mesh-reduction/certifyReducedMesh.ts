import { adjacentFloat64 } from "../binary64/binary64Operations/adjacentFloat64";
import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { buildFastWindingBvh } from "../fast-winding/buildFastWindingBvh";
import { fillFastWindingBounds } from "../fast-winding/fillFastWindingBounds";
import { roundMotionKeyFraction } from "../exact-polynomials/motionKeyFraction/roundMotionKeyFraction";
import { sqrtMotionKeyFraction } from "../exact-polynomials/motionKeyFraction/sqrtMotionKeyFraction";
import { upperSum } from "../shape-separation/upperSum";
import { exactTriangleWitness } from "../triangle-geometry/exactTriangleWitness";
import type { ICertifyReducedMeshObserver } from "./ICertifyReducedMeshObserver";
import type { IPreparedReductionSource } from "./IPreparedReductionSource";
import type { IPreparedReductionSurface } from "./IPreparedReductionSurface";
import type { IReducedMeshCertificate } from "./IReducedMeshCertificate";
import { measureProjectedCover } from "./measureProjectedCover";
import { measureReductionBounds } from "./measureReductionBounds";
import { packReductionFaces } from "./packReductionFaces";
import { prepareReductionSurface } from "./prepareReductionSurface";

const MAX_SUBDIV_DEPTH: number = 5;
const RAD2DEG: number = 180 / Math.PI;

type IPreparedSurface = IPreparedReductionSurface;

/** A matching oriented face needs no hierarchy. Build it at the first unmatched face. */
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

/** Lower endpoint after a nonnegative difference, square or sum. */
function lower(value: number): number {
  if (value === 0) return 0;
  return value === Infinity ? Number.MAX_VALUE : adjacentFloat64(value, false);
}

function boxDistanceSquared(
  boxes: Float64Array, index: number, x: number, y: number, z: number,
): number {
  const i = 6 * index;
  const dx = x < boxes[i]! ? boxes[i]! - x : x > boxes[i + 3]! ? x - boxes[i + 3]! : 0;
  const dy = y < boxes[i + 1]! ? boxes[i + 1]! - y : y > boxes[i + 4]! ? y - boxes[i + 4]! : 0;
  const dz = z < boxes[i + 2]! ? boxes[i + 2]! - z : z > boxes[i + 5]! ? z - boxes[i + 5]! : 0;
  const xGap: number = lower(dx);
  const yGap: number = lower(dy);
  const zGap: number = lower(dz);
  return lower(lower(lower(xGap * xGap) + lower(yGap * yGap)) + lower(zGap * zGap));
}

/**
 * Certify a reduced mesh against its source over every interior point in both
 * directions (source -> reduced and reduced -> source) using convex triangle
 * and projected polygon cover before bounded midpoint subdivision.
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
  }
  const reducedWorld: Int32Array = new Int32Array(reducedIndices.length);
  for (let i: number = 0; i < reducedIndices.length; ++i) {
    const slot: number = reducedIndices[i]!;
    if (!Number.isInteger(slot) || slot < 0 || slot >= reducedVertices.length)
      return fail("invalid_topology");
    const vertex: number = reducedVertices[slot]!;
    kept[vertex] = 1;
    reducedWorld[i] = vertex;
  }

  for (let v: number = 0; v < vertexCount && v < locked.length; ++v)
    if (locked[v] && !kept[v]) return fail("locked_vertex_lost");

  let sourceSurf: IPreparedSurface | null;
  if (preparedSource) sourceSurf = preparedSource.surface;
  else {
    const packed: Int32Array | null = packReductionFaces(sourceIndices, positions.length / 3);
    if (packed === null) return fail("invalid_topology");
    sourceSurf = prepareReductionSurface(positions, packed, "source");
  }
  if (sourceSurf === null) return fail("invalid_topology");
  // Equal ordered vertex identities give the same boxes and face normals.
  // The two directional passes below also skip all of their coincident faces.
  const sourceFaces: Int32Array = sourceSurf.verts;
  const identical: boolean = reducedWorld.length === sourceFaces.length &&
    reducedWorld.every((v, i) => v === sourceFaces[i]);
  const reducedSurf: IPreparedSurface | null = identical
    ? sourceSurf
    : prepareReductionSurface(positions, reducedWorld, "reduced");
  if (reducedSurf === null)
    return fail("invalid_topology");

  type Hit = { readonly tri: number; readonly dist: number };
  let pendingDistances: Float64Array | undefined;
  type Square = { readonly numerator: bigint; readonly denominator: bigint };
  const zero: Square = { numerator: 0n, denominator: 1n };
  const values: number[] = [];
  const grid: bigint[] = [];

  let subdivisions: number = 0;
  let maxNormalAngleDegrees: number = 0;

  const forward = certifyDirection(sourceSurf, reducedSurf);
  if (!forward.certified)
    return fail(
      "forward_uncertified",
      forward.bound,
      Infinity,
      maxNormalAngleDegrees,
      subdivisions,
    );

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
    if (fromSurf === toSurf) return { certified: true, bound: 0 };
    let worst: number = 0;
    for (let f: number = 0; f < fromSurf.count; ++f) {
      const f3: number = 3 * f;
      // A shared oriented index triple is its own exact surface and normal witness.
      if (f < toSurf.count && fromSurf.verts[f3] === toSurf.verts[f3] &&
          fromSurf.verts[f3 + 1] === toSurf.verts[f3 + 1] &&
          fromSurf.verts[f3 + 2] === toSurf.verts[f3 + 2]) continue;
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
    previousA?: Hit,
    previousB?: Hit,
    previousC?: Hit,
  ): { readonly certified: boolean; readonly bound: number } {
    // The upward root is the least binary64 enclosing the exact distance.
    // If it exceeds a representable budget, no child containing that
    // corner can certify. Do not report a partial distance as an upper bound.
    const aHit: Hit = previousA ?? nearestOnSurface(ax, ay, az, toSurf);
    if (aHit.dist > error) return { certified: false, bound: Infinity };
    if (aHit.dist === 0) {
      const offset: number = 3 * aHit.tri;
      const va: number = 3 * toSurf.verts[offset]!;
      const vb: number = 3 * toSurf.verts[offset + 1]!;
      const vc: number = 3 * toSurf.verts[offset + 2]!;
      if (ax === positions[va] && ay === positions[va + 1] && az === positions[va + 2] &&
          bx === positions[vb] && by === positions[vb + 1] && bz === positions[vb + 2] &&
          cx === positions[vc] && cy === positions[vc + 1] && cz === positions[vc + 2]) {
        recordNormalDeviation(nx, ny, nz, toSurf, aHit.tri);
        return { certified: true, bound: 0 };
      }
    }
    const bHit: Hit = previousB ?? nearestOnSurface(bx, by, bz, toSurf);
    if (bHit.dist > error) return { certified: false, bound: Infinity };
    const cHit: Hit = previousC ?? nearestOnSurface(cx, cy, cz, toSurf);
    if (cHit.dist > error) return { certified: false, bound: Infinity };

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
      const m: number = Math.max(dA, dB, dC);
      if (m < bestSingle || (m === bestSingle && t < bestSingleTri)) {
        bestSingle = m;
        bestSingleTri = t;
      }
    }
    if (bestSingle <= error) {
      recordNormalDeviation(nx, ny, nz, toSurf, bestSingleTri);
      return { certified: true, bound: bestSingle };
    }

    // Case 2: Cover by projected polygons with a bounded lift to each target face.
    const projectedBound: number = measureUnionBound(
      ax, ay, az, bx, by, bz, cx, cy, cz, nx, ny, nz, toSurf,
    );
    if (projectedBound <= error) return { certified: true, bound: projectedBound };

    // Case 3: Universal exact triangle bound: every interior point is within (2/3)*L of a corner.
    const lab: number = edgeLength(ax, ay, az, bx, by, bz);
    const lbc: number = edgeLength(bx, by, bz, cx, cy, cz);
    const lca: number = edgeLength(cx, cy, cz, ax, ay, az);
    const maxEdge: number = Math.max(lab, lbc, lca);
    const cornerMax: number = Math.max(aHit.dist, bHit.dist, cHit.dist);
    const lipBound: number = upperSum(cornerMax, upper(adjacentFloat64(2 / 3, true) * maxEdge));
    if (lipBound <= error) {
      for (let k: number = 0; k < candidates.length; ++k)
        recordNormalDeviation(nx, ny, nz, toSurf, candidates[k]!);
      return { certified: true, bound: lipBound };
    }

    if (depth >= MAX_SUBDIV_DEPTH) {
      return { certified: false, bound: Math.min(bestSingle, lipBound) };
    }

    // The rounded children cover an affine perturbation of the parent.
    // Add the largest midpoint displacement once to the child bound.
    let roundoff: number = 0;
    function midpoint(a: number, b: number): number {
      const sum: number = a + b;
      // Halve before an overflowing addition. Both terms then have normal halves.
      const value: number = Math.abs(sum) === Infinity ? a / 2 + b / 2 : sum / 2;
      if (value + value !== sum || upperSum(a, b) !== -upperSum(-a, -b)) {
        const step: number = Math.abs(value) * Number.EPSILON + Number.MIN_VALUE;
        roundoff = Math.max(roundoff, 3 * step);
      }
      return value;
    }
    ++subdivisions;
    const mabX: number = midpoint(ax, bx), mabY: number = midpoint(ay, by), mabZ: number = midpoint(az, bz);
    const mbcX: number = midpoint(bx, cx), mbcY: number = midpoint(by, cy), mbcZ: number = midpoint(bz, cz);
    const mcaX: number = midpoint(cx, ax), mcaY: number = midpoint(cy, ay), mcaZ: number = midpoint(cz, az);
    // Across the four children only three midpoints are new. Visit them
    // in first-use order, retaining the parent's ties and target ordinals.
    const ab: Hit = nearestOnSurface(mabX, mabY, mabZ, toSurf);
    if (ab.dist > error) return { certified: false, bound: Infinity };
    const ca: Hit = nearestOnSurface(mcaX, mcaY, mcaZ, toSurf);
    if (ca.dist > error) return { certified: false, bound: Infinity };
    const left = certifyTri(
      ax, ay, az, mabX, mabY, mabZ, mcaX, mcaY, mcaZ,
      nx, ny, nz, toSurf, depth + 1, aHit, ab, ca,
    );
    if (!left.certified) return left;
    const bc: Hit = nearestOnSurface(mbcX, mbcY, mbcZ, toSurf);
    if (bc.dist > error) return { certified: false, bound: Infinity };
    const right = certifyTri(
      mabX, mabY, mabZ, bx, by, bz, mbcX, mbcY, mbcZ,
      nx, ny, nz, toSurf, depth + 1, ab, bHit, bc,
    );
    if (!right.certified) return right;
    const top = certifyTri(
      mcaX, mcaY, mcaZ, mbcX, mbcY, mbcZ, cx, cy, cz,
      nx, ny, nz, toSurf, depth + 1, ca, bc, cHit,
    );
    if (!top.certified) return top;
    const middle = certifyTri(
      mabX, mabY, mabZ, mbcX, mbcY, mbcZ, mcaX, mcaY, mcaZ,
      nx, ny, nz, toSurf, depth + 1, ab, bc, ca,
    );
    if (!middle.certified) return middle;
    const worstSub: number = Math.max(left.bound, right.bound, top.bound, middle.bound);
    const bound: number = upperSum(worstSub, roundoff);
    return { certified: bound <= error, bound };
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
    const x: number = toSurf.normals[t3]!;
    const y: number = toSurf.normals[t3 + 1]!;
    const z: number = toSurf.normals[t3 + 2]!;
    const sine: number = hypotBinary64(ny * z - nz * y, nz * x - nx * z, nx * y - ny * x);
    const deg: number = atan2Binary64(sine, dot) * RAD2DEG;
    if (deg > maxNormalAngleDegrees) maxNormalAngleDegrees = deg;
  }

  function squared(
    px: number, py: number, pz: number,
    surf: IPreparedSurface, tri: number,
  ): Square {
    observe?.onPrimitiveTest?.(surf.side);
    const t: number = 3 * tri;
    const a: number = 3 * surf.verts[t]!;
    const b: number = 3 * surf.verts[t + 1]!;
    const c: number = 3 * surf.verts[t + 2]!;
    if ((px === positions[a] && py === positions[a + 1] && pz === positions[a + 2]) ||
        (px === positions[b] && py === positions[b + 1] && pz === positions[b + 2]) ||
        (px === positions[c] && py === positions[c + 1] && pz === positions[c + 2])) return zero;
    const { residual, denominator } = exactTriangleWitness(
      positions, a, b, c, px, py, pz, values, grid,
    );
    return { numerator: residual, denominator };
  }

  function distPointToTri(
    px: number, py: number, pz: number,
    surf: IPreparedSurface, tri: number,
  ): number {
    return sqrtMotionKeyFraction(squared(px, py, pz, surf, tri), 1);
  }

  function nearestOnSurface(
    px: number, py: number, pz: number, surf: IPreparedSurface,
  ): Hit {
    const { tree, bounds, pending } = searchIndex(surf, observe);
    pendingDistances ??= new Float64Array(pending.length);
    const gaps: Float64Array = pendingDistances;
    gaps[0] = 0;
    let best: Square | undefined;
    let bestTri: number = -1;
    let bestSq: number = Infinity;
    let size: number = 1;
    pending[0] = 0;
    while (size) {
      const node: number = pending[--size]!;
      observe?.onNodeVisit?.(surf.side);
      // The nearer child may have lowered the incumbent since this push.
      if (gaps[size]! > bestSq) continue;
      const count: number = tree.count[node]!;
      if (count === 0) {
        const left: number = tree.left[node]!;
        const right: number = tree.right[node]!;
        const a: number = boxDistanceSquared(bounds, left, px, py, pz);
        const b: number = boxDistanceSquared(bounds, right, px, py, pz);
        if (Math.max(a, b) <= bestSq) {
          pending[size] = a <= b ? right : left;
          gaps[size++] = Math.max(a, b);
        }
        if (Math.min(a, b) <= bestSq) {
          pending[size] = a <= b ? left : right;
          gaps[size++] = Math.min(a, b);
        }
        continue;
      }
      const start: number = tree.start[node]!;
      for (let i: number = start; i < start + count; ++i) {
        const t: number = tree.order[i]!;
        const lowerBound: number = boxDistanceSquared(surf.aabb, t, px, py, pz);
        if (lowerBound > bestSq || (lowerBound === bestSq && t > bestTri && best)) continue;
        const candidate: Square = squared(px, py, pz, surf, t);
        if (best) {
          const cmp: bigint = candidate.numerator * best.denominator - best.numerator * candidate.denominator;
          if (cmp > 0n || (cmp === 0n && t > bestTri)) continue;
        }
        best = candidate;
        bestTri = t;
        bestSq = roundMotionKeyFraction(candidate, 1);
      }
    }
    // Take the directed root of the fraction itself. Its square can round
    // outside binary64 even when the distance is representable.
    return { tri: bestTri, dist: sqrtMotionKeyFraction(best!, 1) };
  }

  function measureUnionBound(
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
    const minX: number = -upperSum(-Math.min(ax, bx, cx), error);
    const minY: number = -upperSum(-Math.min(ay, by, cy), error);
    const minZ: number = -upperSum(-Math.min(az, bz, cz), error);
    const maxX: number = upperSum(Math.max(ax, bx, cx), error);
    const maxY: number = upperSum(Math.max(ay, by, cy), error);
    const maxZ: number = upperSum(Math.max(az, bz, cz), error);
    const aabb: Float64Array = surf.aabb;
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
    return measureProjectedCover(
      [ax, ay, az, bx, by, bz, cx, cy, cz],
      positions, surf.verts, candidates, drop, error,
      (t: number): void => recordNormalDeviation(nx, ny, nz, surf, t),
    );
  }
}

function upper(value: number): number {
  return value >= Number.MAX_VALUE ? Infinity : adjacentFloat64(value, true);
}

function edgeLength(
  ax: number, ay: number, az: number,
  bx: number, by: number, bz: number,
): number {
  const x: number = ax < bx ? upperSum(bx, -ax) : upperSum(ax, -bx);
  const y: number = ay < by ? upperSum(by, -ay) : upperSum(ay, -by);
  const z: number = az < bz ? upperSum(bz, -az) : upperSum(az, -bz);
  if (Math.max(x, y, z) === Infinity) return Infinity;
  // The length routine allows three ulps.
  return upper(upper(upper(hypotBinary64(x, y, z))));
}
