import type { IAutoMovieVector3 } from "@automovie/interface";

import {
  decomposeFiniteBinary64,
  hypotBinary64,
  powBinary64,
} from "../../binary64/binary64Operations";
import type { IPhysicalShapePenetration } from "./IPhysicalShapePenetration";

const LOW_SCALE: number = powBinary64(2, -511);
const HIGH_SCALE: number = powBinary64(2, 511);

// Squaring a triple product requires six powers of the coordinate scale.
const SMALL_SIMPLEX = powBinary64(2, -160);
const LARGE_SIMPLEX = powBinary64(2, 160);
const OTHER_AXES: readonly IAutoMovieVector3[] = [
  { x: 0, y: 1, z: 0 },
  { x: 0, y: 0, z: 1 },
  { x: -1, y: 0, z: 0 },
  { x: 0, y: -1, z: 0 },
  { x: 0, y: 0, z: -1 },
];

function vecLen(x: number, y: number, z: number): number {
  const largest: number = Math.max(Math.abs(x), Math.abs(y), Math.abs(z));
  return largest > 0 && (largest < LOW_SCALE || largest > HIGH_SCALE)
    ? hypotBinary64(x, y, z)
    : Math.sqrt(x * x + y * y + z * z);
}

/**
 * A starting allocation, following Jolt's triangle workspace size.
 *
 * @reference [Jolt Physics](https://github.com/jrouwe/JoltPhysics): the size of the
 * workspace
 */
const INITIAL_FACES: number = 256;

/** Binary64 roundoff in a signed plane distance, relative to its scale. */
const PLANE_ROUNDOFF: number = 8 * Number.EPSILON;

/** Roundoff when comparing unit normals on the same supporting plane. */
const COPLANAR_ROUNDOFF: number = 4 * PLANE_ROUNDOFF;

/**
 * Read how deep two overlapping convex colliders interpenetrate.
 *
 * The Expanding Polytope Algorithm (van den Bergen 2003, section 4.3.8) runs
 * on `A - B`, seeded by GJK's intersection simplex (Gilbert, Johnson and
 * Keerthi 1988). It grows the hull beyond the nearest face until the support
 * gap meets the tolerance. A failed expansion restarts with another
 * enclosing simplex. EPA reads polytopes, so the pair contact hands it a
 * round shape's core. The nearest face gives the depth and normal; its
 * barycentric weights give the witnesses. Null when no positive-depth
 * overlap is found.
 */
export function physicalShapePenetration(
  supportA: (direction: IAutoMovieVector3) => IAutoMovieVector3,
  supportB: (direction: IAutoMovieVector3) => IAutoMovieVector3,
): IPhysicalShapePenetration | null {
  let unit = 1;
  /** The greatest coordinate of the difference that any support has shown. */
  let span = 0;
  const negDir: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  function support(d: IAutoMovieVector3): IVertex {
    const a: IAutoMovieVector3 = supportA(d);
    negDir.x = -d.x;
    negDir.y = -d.y;
    negDir.z = -d.z;
    const b: IAutoMovieVector3 = supportB(negDir);
    const p: IAutoMovieVector3 = {
      x: (a.x - b.x) / unit,
      y: (a.y - b.y) / unit,
      z: (a.z - b.z) / unit,
    };
    span = Math.max(span, Math.abs(p.x), Math.abs(p.y), Math.abs(p.z));
    return { p, a, b };
  }
  function search(first: IVertex): IPhysicalShapePenetration | null | undefined {
    let result = expand(support, { x: 1, y: 0, z: 0 }, first);
    // A degenerate tetrahedron or exhausted GJK search cannot certify
    // separation. Try the other principal directions before reporting failure.
    if (result === undefined)
      for (const seed of OTHER_AXES) {
        result = expand(support, { ...seed }, support(seed));
        if (result !== undefined) break;
      }
    return result;
  }
  function leavesRange(): boolean {
    return span < SMALL_SIMPLEX || span > LARGE_SIMPLEX;
  }
  const first = support({ x: 1, y: 0, z: 0 });
  if (first.p.x <= 0) return null;
  let result = leavesRange() ? undefined : search(first);
  // The first support may be a grazing point on a large body, which only a
  // later one shows. The products of that search may have overflowed. Read the
  // whole box, choose an exact binary unit and search again.
  if (leavesRange()) {
    for (const axis of OTHER_AXES) support(axis);
    const { significand, exponent } = decomposeFiniteBinary64(span);
    unit = powBinary64(
      2,
      Math.max(
        -1022,
        Math.min(1023, exponent + significand.toString(2).length - 1),
      ),
    );
    result = search(support({ x: 1, y: 0, z: 0 }));
  }
  if (result === undefined)
    throw new RangeError("Convex contact failed to establish separation or a converged penetration depth.");
  // Only the Minkowski difference was scaled. The witnesses stayed in metres.
  if (result !== null) result.depth *= unit;
  return result;
}

/** Dimensionless guard for a barycentric solve's products and division. */
const BARYCENTRIC_ROUNDOFF: number = 1e-10;

/**
 * Undefined asks for a new simplex. Null requires a separating support plane.
 *
 * @reference [Bullet](https://github.com/bulletphysics/bullet3): the winding of the
 * first tetrahedron
 * @reference [MuJoCo](https://github.com/google-deepmind/mujoco): the horizon that
 * keeps nearly coplanar faces
 * @reference [Jolt Physics](https://github.com/jrouwe/JoltPhysics): the triangle that
 * holds the projected origin
 */
function expand(
  support: (d: IAutoMovieVector3) => IVertex,
  direction: IAutoMovieVector3,
  seed: IVertex,
): IPhysicalShapePenetration | null | undefined {
  const simplex = enclose(support, direction, seed);
  if (simplex === null || simplex === undefined) return simplex;
  let scale: number = 0;
  for (let i: number = 0; i < simplex.length; ++i) {
    const vp: IAutoMovieVector3 = simplex[i]!.p;
    const len: number = vecLen(vp.x, vp.y, vp.z);
    if (len > scale) scale = len;
  }
  // The search ends where a further support adds less than this share of the greatest distance.
  const tolerance: number = 1e-10 * scale;
  const roundoff: number = PLANE_ROUNDOFF * scale;

  // Flat call-local vertex buffers (zero per-vertex wrapper allocations in EPA).
  let vCap: number = 128;
  let vPx: Float64Array = new Float64Array(vCap);
  let vPy: Float64Array = new Float64Array(vCap);
  let vPz: Float64Array = new Float64Array(vCap);
  let vAx: Float64Array = new Float64Array(vCap);
  let vAy: Float64Array = new Float64Array(vCap);
  let vAz: Float64Array = new Float64Array(vCap);
  let vBx: Float64Array = new Float64Array(vCap);
  let vBy: Float64Array = new Float64Array(vCap);
  let vBz: Float64Array = new Float64Array(vCap);
  let hFirst: Int32Array = new Int32Array(vCap);
  let hStamp: Int32Array = new Int32Array(vCap);
  let vCount: number = 4;
  for (let i: number = 0; i < 4; ++i) {
    const sv: IVertex = simplex[i]!;
    vPx[i] = sv.p.x;
    vPy[i] = sv.p.y;
    vPz[i] = sv.p.z;
    vAx[i] = sv.a.x;
    vAy[i] = sv.a.y;
    vAz[i] = sv.a.z;
    vBx[i] = sv.b.x;
    vBy[i] = sv.b.y;
    vBz[i] = sv.b.z;
  }

  function growVerts(): void {
    vCap *= 2;
    const growF64 = (src: Float64Array): Float64Array => {
      const dst: Float64Array = new Float64Array(vCap);
      dst.set(src);
      return dst;
    };
    const growI32 = (src: Int32Array): Int32Array => {
      const dst: Int32Array = new Int32Array(vCap);
      dst.set(src);
      return dst;
    };
    vPx = growF64(vPx);
    vPy = growF64(vPy);
    vPz = growF64(vPz);
    vAx = growF64(vAx);
    vAy = growF64(vAy);
    vAz = growF64(vAz);
    vBx = growF64(vBx);
    vBy = growF64(vBy);
    vBz = growF64(vBz);
    hFirst = growI32(hFirst);
    hStamp = growI32(hStamp);
  }

  // Double-buffered flat call-local face arrays (zero per-face object allocations).
  let fCap: number = INITIAL_FACES;
  let fA: Int32Array = new Int32Array(fCap);
  let fB: Int32Array = new Int32Array(fCap);
  let fC: Int32Array = new Int32Array(fCap);
  let fNx: Float64Array = new Float64Array(fCap);
  let fNy: Float64Array = new Float64Array(fCap);
  let fNz: Float64Array = new Float64Array(fCap);
  let fDist: Float64Array = new Float64Array(fCap);
  let nA: Int32Array = new Int32Array(fCap);
  let nB: Int32Array = new Int32Array(fCap);
  let nC: Int32Array = new Int32Array(fCap);
  let nNx: Float64Array = new Float64Array(fCap);
  let nNy: Float64Array = new Float64Array(fCap);
  let nNz: Float64Array = new Float64Array(fCap);
  let nDist: Float64Array = new Float64Array(fCap);

  function ensureFaceCap(needed: number): void {
    if (needed <= fCap) return;
    while (fCap < needed) fCap *= 2;
    const growI32 = (src: Int32Array): Int32Array => {
      const dst: Int32Array = new Int32Array(fCap);
      dst.set(src);
      return dst;
    };
    const growF64 = (src: Float64Array): Float64Array => {
      const dst: Float64Array = new Float64Array(fCap);
      dst.set(src);
      return dst;
    };
    fA = growI32(fA);
    fB = growI32(fB);
    fC = growI32(fC);
    fNx = growF64(fNx);
    fNy = growF64(fNy);
    fNz = growF64(fNz);
    fDist = growF64(fDist);
    nA = growI32(nA);
    nB = growI32(nB);
    nC = growI32(nC);
    nNx = growF64(nNx);
    nNy = growF64(nNy);
    nNz = growF64(nNz);
    nDist = growF64(nDist);
  }

  function appendFace(
    dstA: Int32Array,
    dstB: Int32Array,
    dstC: Int32Array,
    dstNx: Float64Array,
    dstNy: Float64Array,
    dstNz: Float64Array,
    dstDist: Float64Array,
    at: number,
    a: number,
    b: number,
    c: number,
    flipFace: boolean,
  ): boolean {
    const pax: number = vPx[a]!;
    const pay: number = vPy[a]!;
    const paz: number = vPz[a]!;
    const abx: number = vPx[b]! - pax;
    const aby: number = vPy[b]! - pay;
    const abz: number = vPz[b]! - paz;
    const acx: number = vPx[c]! - pax;
    const acy: number = vPy[c]! - pay;
    const acz: number = vPz[c]! - paz;
    const nx: number = aby * acz - abz * acy;
    const ny: number = abz * acx - abx * acz;
    const nz: number = abx * acy - aby * acx;
    const length: number = vecLen(nx, ny, nz);
    if (length <= 0) return false;
    const ux: number = nx / length;
    const uy: number = ny / length;
    const uz: number = nz / length;
    const dist: number = ux * pax + uy * pay + uz * paz;
    if (flipFace) {
      dstA[at] = a;
      dstB[at] = c;
      dstC[at] = b;
      dstNx[at] = -ux;
      dstNy[at] = -uy;
      dstNz[at] = -uz;
      dstDist[at] = -dist;
    } else {
      dstA[at] = a;
      dstB[at] = b;
      dstC[at] = c;
      dstNx[at] = ux;
      dstNy[at] = uy;
      dstNz[at] = uz;
      dstDist[at] = dist;
    }
    return true;
  }

  // Bullet3 d3afe76132fc (`btGjkEpa2.cpp`, zlib) winds the entire tetrahedron
  // from its signed volume. A face through the origin cannot orient itself by
  // its plane distance, but the opposite vertex still determines its winding.
  let faceCount: number = 0;
  let reverse: boolean = false;
  if (appendFace(fA, fB, fC, fNx, fNy, fNz, fDist, 0, 0, 1, 2, false)) {
    reverse =
      fNx[0]! * (vPx[3]! - vPx[0]!) +
        fNy[0]! * (vPy[3]! - vPy[0]!) +
        fNz[0]! * (vPz[3]! - vPz[0]!) >
      0;
    if (reverse) {
      fB[0] = 2;
      fC[0] = 1;
      fNx[0] = -fNx[0]!;
      fNy[0] = -fNy[0]!;
      fNz[0] = -fNz[0]!;
      fDist[0] = -fDist[0]!;
    }
    faceCount = 1;
  }
  if (appendFace(fA, fB, fC, fNx, fNy, fNz, fDist, faceCount, 0, 3, 1, reverse))
    ++faceCount;
  if (appendFace(fA, fB, fC, fNx, fNy, fNz, fDist, faceCount, 0, 2, 3, reverse))
    ++faceCount;
  if (appendFace(fA, fB, fC, fNx, fNy, fNz, fDist, faceCount, 1, 3, 2, reverse))
    ++faceCount;

  // Stamped per-vertex linked list for O(1)-amortized horizon edge cancellation
  // preserving exact insertion order of surviving horizon edges without shifts.
  let hCap: number = 3 * INITIAL_FACES;
  let hFrom: Int32Array = new Int32Array(hCap);
  let hTo: Int32Array = new Int32Array(hCap);
  let hNext: Int32Array = new Int32Array(hCap);
  let hAlive: Uint8Array = new Uint8Array(hCap);
  let stamp: number = 0;
  let horizonLen: number = 0;
  let aliveEdges: number = 0;
  const queryDir: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

  function addHorizon(from: number, to: number): void {
    if (hStamp[to] === stamp) {
      for (let e: number = hFirst[to]!; e !== -1; e = hNext[e]!) {
        if (hAlive[e] === 1 && hTo[e] === from) {
          hAlive[e] = 0;
          --aliveEdges;
          return;
        }
      }
    }
    const e: number = horizonLen++;
    hFrom[e] = from;
    hTo[e] = to;
    hAlive[e] = 1;
    ++aliveEdges;
    if (hStamp[from] !== stamp) {
      hStamp[from] = stamp;
      hFirst[from] = e;
      hNext[e] = -1;
    } else {
      hNext[e] = hFirst[from]!;
      hFirst[from] = e;
    }
  }

  let nearestIdx: number = -1;
  while (faceCount > 0) {
    nearestIdx = 0;
    let nearestDist: number = fDist[0]!;
    for (let i: number = 1; i < faceCount; ++i) {
      const d: number = fDist[i]!;
      if (d < nearestDist) {
        nearestDist = d;
        nearestIdx = i;
      }
    }
    const nnx: number = fNx[nearestIdx]!;
    const nny: number = fNy[nearestIdx]!;
    const nnz: number = fNz[nearestIdx]!;
    queryDir.x = nnx;
    queryDir.y = nny;
    queryDir.z = nnz;
    const v: IVertex = support(queryDir);
    const vpx: number = v.p.x;
    const vpy: number = v.p.y;
    const vpz: number = v.p.z;
    const upper: number = vpx * nnx + vpy * nny + vpz * nnz;
    // Own support dot product can overflow binary64 on huge scaled polytopes.
    if (Math.abs(upper) === Infinity) return undefined;
    if (upper <= 0) return null;
    if (upper - nearestDist < tolerance) break;
    // A polytope has finitely many support vertex pairs. A repeated
    // difference with an open gap means this hull cannot grow correctly.
    for (let i: number = 0; i < vCount; ++i)
      if (vPx[i] === vpx && vPy[i] === vpy && vPz[i] === vpz) return undefined;

    if (vCount === vCap) growVerts();
    const index: number = vCount++;
    vPx[index] = vpx;
    vPy[index] = vpy;
    vPz[index] = vpz;
    vAx[index] = v.a.x;
    vAy[index] = v.a.y;
    vAz[index] = v.a.z;
    vBx[index] = v.b.x;
    vBy[index] = v.b.y;
    vBz[index] = v.b.z;

    const maxEdges: number = 3 * faceCount;
    if (maxEdges > hCap) {
      while (hCap < maxEdges) hCap *= 2;
      hFrom = new Int32Array(hCap);
      hTo = new Int32Array(hCap);
      hNext = new Int32Array(hCap);
      hAlive = new Uint8Array(hCap);
    }
    ++stamp;
    horizonLen = 0;
    aliveEdges = 0;
    let nextCount: number = 0;

    for (let i: number = 0; i < faceCount; ++i) {
      const fa: number = fA[i]!;
      const fnx: number = fNx[i]!;
      const fny: number = fNy[i]!;
      const fnz: number = fNz[i]!;
      const facing: number =
        fnx * (vpx - vPx[fa]!) +
        fny * (vpy - vPy[fa]!) +
        fnz * (vpz - vPz[fa]!);
      // MuJoCo da8449a12f4c (`horizonRec`, Apache-2.0) keeps faces whose
      // visibility is within roundoff. Cancelling their edges would open the
      // horizon on a coplanar face and create a spurious triangle.
      if (facing > roundoff) {
        const fb: number = fB[i]!;
        const fc: number = fC[i]!;
        addHorizon(fa, fb);
        addHorizon(fb, fc);
        addHorizon(fc, fa);
      } else {
        nA[nextCount] = fa;
        nB[nextCount] = fB[i]!;
        nC[nextCount] = fC[i]!;
        nNx[nextCount] = fnx;
        nNy[nextCount] = fny;
        nNz[nextCount] = fnz;
        nDist[nextCount] = fDist[i]!;
        ++nextCount;
      }
    }
    if (aliveEdges === 0) return undefined;
    ensureFaceCap(nextCount + aliveEdges);
    const enclosesOrigin: boolean = nearestDist > roundoff;
    let defect: boolean = false;
    for (let i: number = 0; i < horizonLen; ++i) {
      if (hAlive[i] === 0) continue;
      if (
        !appendFace(
          nA,
          nB,
          nC,
          nNx,
          nNy,
          nNz,
          nDist,
          nextCount,
          hFrom[i]!,
          hTo[i]!,
          index,
          false,
        )
      )
        continue;
      if (enclosesOrigin && nDist[nextCount]! < 0) {
        defect = true;
        break;
      }
      ++nextCount;
    }
    if (defect || nextCount === 0) return undefined;
    faceCount = nextCount;
    let tmpI: Int32Array = fA;
    fA = nA;
    nA = tmpI;
    tmpI = fB;
    fB = nB;
    nB = tmpI;
    tmpI = fC;
    fC = nC;
    nC = tmpI;
    let tmpF: Float64Array = fNx;
    fNx = nNx;
    nNx = tmpF;
    tmpF = fNy;
    fNy = nNy;
    nNy = tmpF;
    tmpF = fNz;
    fNz = nNz;
    nNz = tmpF;
    tmpF = fDist;
    fDist = nDist;
    nDist = tmpF;
  }
  if (nearestIdx < 0) return undefined;
  const finalDist: number = fDist[nearestIdx]!;
  if (finalDist <= 0) return undefined;

  // The origin's projection on the nearest face, in barycentric weights.
  const fnx: number = fNx[nearestIdx]!;
  const fny: number = fNy[nearestIdx]!;
  const fnz: number = fNz[nearestIdx]!;
  const px: number = fnx * finalDist;
  const py: number = fny * finalDist;
  const pz: number = fnz * finalDist;
  let witnessIdx: number = nearestIdx;
  let weights: [number, number, number] = barycentricFlat(
    px,
    py,
    pz,
    fA[nearestIdx]!,
    fB[nearestIdx]!,
    fC[nearestIdx]!,
    vPx,
    vPy,
    vPz,
  );
  // Jolt Physics 7f019b736a52 (`EPAConvexHullBuilder.h`, MIT) uses the
  // coplanar triangle that contains the projection of the origin. Retain the
  // closest plane for depth and use the containing triangle for its witnesses.
  if (
    weights[0] < -BARYCENTRIC_ROUNDOFF ||
    weights[1] < -BARYCENTRIC_ROUNDOFF ||
    weights[2] < -BARYCENTRIC_ROUNDOFF
  ) {
    const coplanarDistance: number = 4 * roundoff;
    for (let i: number = 0; i < faceCount; ++i) {
      if (
        i === nearestIdx ||
        Math.abs(fDist[i]! - finalDist) > coplanarDistance ||
        Math.abs(fNx[i]! - fnx) > COPLANAR_ROUNDOFF ||
        Math.abs(fNy[i]! - fny) > COPLANAR_ROUNDOFF ||
        Math.abs(fNz[i]! - fnz) > COPLANAR_ROUNDOFF
      )
        continue;
      const projected: [number, number, number] = barycentricFlat(
        px,
        py,
        pz,
        fA[i]!,
        fB[i]!,
        fC[i]!,
        vPx,
        vPy,
        vPz,
      );
      if (
        projected[0] >= -BARYCENTRIC_ROUNDOFF &&
        projected[1] >= -BARYCENTRIC_ROUNDOFF &&
        projected[2] >= -BARYCENTRIC_ROUNDOFF
      ) {
        witnessIdx = i;
        weights = projected;
        break;
      }
    }
  }
  const u: number = weights[0];
  const v: number = weights[1];
  const w: number = weights[2];
  const wa: number = fA[witnessIdx]!;
  const wb: number = fB[witnessIdx]!;
  const wc: number = fC[witnessIdx]!;
  return {
    depth: finalDist,
    normal: { x: fnx, y: fny, z: fnz },
    pointA: {
      x: vAx[wa]! * u + vAx[wb]! * v + vAx[wc]! * w,
      y: vAy[wa]! * u + vAy[wb]! * v + vAy[wc]! * w,
      z: vAz[wa]! * u + vAz[wb]! * v + vAz[wc]! * w,
    },
    pointB: {
      x: vBx[wa]! * u + vBx[wb]! * v + vBx[wc]! * w,
      y: vBy[wa]! * u + vBy[wb]! * v + vBy[wc]! * w,
      z: vBz[wa]! * u + vBz[wb]! * v + vBz[wc]! * w,
    },
  };
}

/** A Minkowski-difference vertex with the support points it came from. */
interface IVertex {
  /** The difference point, `a - b`. */
  p: IAutoMovieVector3;

  /** The first shape's support point. */
  a: IAutoMovieVector3;

  /** The second shape's support point. */
  b: IAutoMovieVector3;
}

/** Find a difference tetrahedron reaching or enclosing the origin, or null. */
function enclose(
  support: (d: IAutoMovieVector3) => IVertex,
  direction: IAutoMovieVector3,
  first: IVertex,
): IVertex[] | null | undefined {
  if (
    first.p.x * direction.x + first.p.y * direction.y + first.p.z * direction.z <=
    0
  )
    return null;
  const simplex: IVertex[] = [first];
  direction.x = -first.p.x;
  direction.y = -first.p.y;
  direction.z = -first.p.z;
  for (let iteration: number = 0; iteration < 64; iteration++) {
    if (vecLen(direction.x, direction.y, direction.z) <= 0) return undefined;
    const v: IVertex = support(direction);
    if (
      v.p.x * direction.x + v.p.y * direction.y + v.p.z * direction.z <= 0
    )
      return null;
    simplex.push(v);
    if (reduceSimplex(simplex, direction)) return simplex;
  }
  return undefined;
}

function setTriple(
  out: IAutoMovieVector3,
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  cx: number,
  cy: number,
  cz: number,
): void {
  const abx: number = ay * bz - az * by;
  const aby: number = az * bx - ax * bz;
  const abz: number = ax * by - ay * bx;
  out.x = aby * cz - abz * cy;
  out.y = abz * cx - abx * cz;
  out.z = abx * cy - aby * cx;
}

function reduceLine(
  simplex: IVertex[],
  b: IVertex,
  a: IVertex,
  dir: IAutoMovieVector3,
): boolean {
  const abx: number = b.p.x - a.p.x;
  const aby: number = b.p.y - a.p.y;
  const abz: number = b.p.z - a.p.z;
  const aox: number = -a.p.x;
  const aoy: number = -a.p.y;
  const aoz: number = -a.p.z;
  if (abx * aox + aby * aoy + abz * aoz <= 0) {
    simplex[0] = a;
    simplex.length = 1;
    dir.x = aox;
    dir.y = aoy;
    dir.z = aoz;
    return false;
  }
  // The origin on the segment's line leaves no normal toward it: any
  // direction perpendicular to the segment completes the simplex.
  simplex[0] = b;
  simplex[1] = a;
  simplex.length = 2;
  setTriple(dir, abx, aby, abz, aox, aoy, aoz, abx, aby, abz);
  if (vecLen(dir.x, dir.y, dir.z) <= 0) {
    setPerpendicular(dir, abx, aby, abz);
  }
  return false;
}

function reduceTriangle(
  simplex: IVertex[],
  c: IVertex,
  b: IVertex,
  a: IVertex,
  dir: IAutoMovieVector3,
): boolean {
  const abx: number = b.p.x - a.p.x;
  const aby: number = b.p.y - a.p.y;
  const abz: number = b.p.z - a.p.z;
  const acx: number = c.p.x - a.p.x;
  const acy: number = c.p.y - a.p.y;
  const acz: number = c.p.z - a.p.z;
  const aox: number = -a.p.x;
  const aoy: number = -a.p.y;
  const aoz: number = -a.p.z;
  const abcx: number = aby * acz - abz * acy;
  const abcy: number = abz * acx - abx * acz;
  const abcz: number = abx * acy - aby * acx;

  const acNx: number = abcy * acz - abcz * acy;
  const acNy: number = abcz * acx - abcx * acz;
  const acNz: number = abcx * acy - abcy * acx;
  if (acNx * aox + acNy * aoy + acNz * aoz > 0) {
    if (acx * aox + acy * aoy + acz * aoz > 0) {
      simplex[0] = c;
      simplex[1] = a;
      simplex.length = 2;
      setTriple(dir, acx, acy, acz, aox, aoy, aoz, acx, acy, acz);
      return false;
    }
    return reduceLine(simplex, b, a, dir);
  }

  const abNx: number = aby * abcz - abz * abcy;
  const abNy: number = abz * abcx - abx * abcz;
  const abNz: number = abx * abcy - aby * abcx;
  if (abNx * aox + abNy * aoy + abNz * aoz > 0)
    return reduceLine(simplex, b, a, dir);

  if (abcx * aox + abcy * aoy + abcz * aoz > 0) {
    simplex[0] = c;
    simplex[1] = b;
    simplex[2] = a;
    simplex.length = 3;
    dir.x = abcx;
    dir.y = abcy;
    dir.z = abcz;
    return false;
  }
  simplex[0] = b;
  simplex[1] = c;
  simplex[2] = a;
  simplex.length = 3;
  dir.x = -abcx;
  dir.y = -abcy;
  dir.z = -abcz;
  return false;
}

// FCL ae86ecde7880 (`simplexToPolytope4`, BSD-3-Clause) treats a starter
// face through the origin separately. Let EPA enclose that boundary instead
// of repeatedly reducing GJK to a face because of cancellation.
/**
 * @reference [FCL](https://github.com/flexible-collision-library/fcl): a first face
 * through the origin read apart
 */
function originOutsideOutward(
  nx: number,
  ny: number,
  nz: number,
  ox: number,
  oy: number,
  oz: number,
  aox: number,
  aoy: number,
  aoz: number,
): boolean {
  let fx: number = nx;
  let fy: number = ny;
  let fz: number = nz;
  if (nx * ox + ny * oy + nz * oz > 0) {
    fx = -nx;
    fy = -ny;
    fz = -nz;
  }
  const x: number = fx * aox;
  const y: number = fy * aoy;
  const z: number = fz * aoz;
  const side: number = x + y + z;
  return (
    side > 0 &&
    side > PLANE_ROUNDOFF * (Math.abs(x) + Math.abs(y) + Math.abs(z))
  );
}

/** Reduce a simplex in place, newest last, toward the origin (Ericson 2005, 9.5). */
function reduceSimplex(simplex: IVertex[], dir: IAutoMovieVector3): boolean {
  const len: number = simplex.length;
  if (len === 2) return reduceLine(simplex, simplex[0]!, simplex[1]!, dir);
  if (len === 3)
    return reduceTriangle(simplex, simplex[0]!, simplex[1]!, simplex[2]!, dir);
  const d: IVertex = simplex[0]!;
  const c: IVertex = simplex[1]!;
  const b: IVertex = simplex[2]!;
  const a: IVertex = simplex[3]!;
  const aox: number = -a.p.x;
  const aoy: number = -a.p.y;
  const aoz: number = -a.p.z;
  const abx: number = b.p.x - a.p.x;
  const aby: number = b.p.y - a.p.y;
  const abz: number = b.p.z - a.p.z;
  const acx: number = c.p.x - a.p.x;
  const acy: number = c.p.y - a.p.y;
  const acz: number = c.p.z - a.p.z;
  const adx: number = d.p.x - a.p.x;
  const ady: number = d.p.y - a.p.y;
  const adz: number = d.p.z - a.p.z;

  if (
    originOutsideOutward(
      aby * acz - abz * acy,
      abz * acx - abx * acz,
      abx * acy - aby * acx,
      adx,
      ady,
      adz,
      aox,
      aoy,
      aoz,
    )
  )
    return reduceTriangle(simplex, c, b, a, dir);
  if (
    originOutsideOutward(
      acy * adz - acz * ady,
      acz * adx - acx * adz,
      acx * ady - acy * adx,
      abx,
      aby,
      abz,
      aox,
      aoy,
      aoz,
    )
  )
    return reduceTriangle(simplex, d, c, a, dir);
  if (
    originOutsideOutward(
      ady * abz - adz * aby,
      adz * abx - adx * abz,
      adx * aby - ady * abx,
      acx,
      acy,
      acz,
      aox,
      aoy,
      aoz,
    )
  )
    return reduceTriangle(simplex, b, d, a, dir);
  return true;
}

/** Write a direction perpendicular to a nonzero vector. */
function setPerpendicular(
  out: IAutoMovieVector3,
  vx: number,
  vy: number,
  vz: number,
): void {
  const ax: number = Math.abs(vx);
  const ay: number = Math.abs(vy);
  const az: number = Math.abs(vz);
  if (ax <= ay && ax <= az) {
    // cross(v, (1, 0, 0))
    out.x = 0;
    out.y = vz;
    out.z = -vy;
  } else if (ay <= az) {
    // cross(v, (0, 1, 0))
    out.x = -vz;
    out.y = 0;
    out.z = vx;
  } else {
    // cross(v, (0, 0, 1))
    out.x = vy;
    out.y = -vx;
    out.z = 0;
  }
}

/** Read barycentric weights on a triangle's plane (Ericson 2005, 3.4). */
function barycentricFlat(
  px: number,
  py: number,
  pz: number,
  a: number,
  b: number,
  c: number,
  vx: Float64Array,
  vy: Float64Array,
  vz: Float64Array,
): [number, number, number] {
  const ax: number = vx[a]!;
  const ay: number = vy[a]!;
  const az: number = vz[a]!;
  const v0x: number = vx[b]! - ax;
  const v0y: number = vy[b]! - ay;
  const v0z: number = vz[b]! - az;
  const v1x: number = vx[c]! - ax;
  const v1y: number = vy[c]! - ay;
  const v1z: number = vz[c]! - az;
  const v2x: number = px - ax;
  const v2y: number = py - ay;
  const v2z: number = pz - az;
  const d00: number = v0x * v0x + v0y * v0y + v0z * v0z;
  const d01: number = v0x * v1x + v0y * v1y + v0z * v1z;
  const d11: number = v1x * v1x + v1y * v1y + v1z * v1z;
  const d20: number = v2x * v0x + v2y * v0y + v2z * v0z;
  const d21: number = v2x * v1x + v2y * v1y + v2z * v1z;
  const denominator: number = d00 * d11 - d01 * d01;
  if (Math.abs(denominator) <= 0) return [1, 0, 0];
  const v: number = (d11 * d20 - d01 * d21) / denominator;
  const w: number = (d00 * d21 - d01 * d20) / denominator;
  return [1 - v - w, v, w];
}
