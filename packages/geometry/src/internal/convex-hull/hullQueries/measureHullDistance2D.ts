import type { IAutoMovieVector3 } from "@automovie/interface";

import { highWord } from "../../binary64/binary64Operations/highWord";
import { hypotBinary64 } from "../../binary64/binary64Operations/hypotBinary64";
import { powerOfTwo } from "../../binary64/binary64Operations/powerOfTwo";
import { orient2d } from "../../binary64/orient2d";
import { segmentSegmentDistance } from "../../segment-geometry/segmentDistanceOperations/segmentSegmentDistance";
import { preparePointHullDistance } from "./preparePointHullDistance";

interface IMinkowskiVertex {
  readonly x: number;
  readonly z: number;
  readonly ia: number;
  readonly ib: number;
}

interface ISegmentClosest {
  readonly x: number;
  readonly z: number;
  readonly distSq: number;
  readonly keep: 1 | 2 | 3;
}

/**
 * The least distance between two convex hulls on the XZ plane, zero where they
 * meet.
 *
 * `y` is ignored. A hull of one or two vertices is its point or segment, and an
 * empty hull gives `Infinity`.
 *
 * Runs 2D Gilbert-Johnson-Keerthi (GJK) over the Minkowski difference
 * `conv(a) - conv(b)`, `O(|a| + |b|)` per iteration, with exact `orient2d`
 * origin containment and power-of-two rescaling for extreme binary64
 * coordinates. A search that reaches its iteration limit measures every pair of
 * edges instead.
 *
 * @see https://doi.org/10.1109/56.2083
 */
export function measureHullDistance2D(
  a: readonly IAutoMovieVector3[],
  b: readonly IAutoMovieVector3[],
  observe?: { readonly onIteration?: () => void },
): number {
  const nA: number = a.length;
  const nB: number = b.length;
  if (nA === 0 || nB === 0) return Infinity;
  if (nA === 1 && nB <= 2) return preparePointHullDistance(b)(a[0]!);
  if (nB === 1 && nA === 2) return preparePointHullDistance(a)(b[0]!);

  const ax: Float64Array = new Float64Array(nA);
  const az: Float64Array = new Float64Array(nA);
  const bx: Float64Array = new Float64Array(nB);
  const bz: Float64Array = new Float64Array(nB);
  let maxAbs: number = 0;
  for (let i: number = 0; i < nA; ++i) {
    const p: IAutoMovieVector3 = a[i]!;
    const x: number = p.x;
    const z: number = p.z;
    ax[i] = x;
    az[i] = z;
    const mx: number = Math.abs(x);
    const mz: number = Math.abs(z);
    if (mx > maxAbs) maxAbs = mx;
    if (mz > maxAbs) maxAbs = mz;
  }
  for (let j: number = 0; j < nB; ++j) {
    const p: IAutoMovieVector3 = b[j]!;
    const x: number = p.x;
    const z: number = p.z;
    bx[j] = x;
    bz[j] = z;
    const mx: number = Math.abs(x);
    const mz: number = Math.abs(z);
    if (mx > maxAbs) maxAbs = mx;
    if (mz > maxAbs) maxAbs = mz;
  }
  if (maxAbs === 0) return 0;

  let scale: number = 1;
  if (maxAbs > 1e140 || maxAbs < 1e-140) {
    // The biased exponent of a positive number is its floor(log2), and the clamp
    // takes in the subnormal numbers, whose word holds no exponent.
    const exp: number = Math.max(
      -1000,
      Math.min(1000, (highWord(maxAbs) >> 20) - 1023),
    );
    const invScale: number = powerOfTwo(-exp);
    scale = powerOfTwo(exp);
    for (let i: number = 0; i < nA; ++i) {
      ax[i] = ax[i]! * invScale;
      az[i] = az[i]! * invScale;
    }
    for (let j: number = 0; j < nB; ++j) {
      bx[j] = bx[j]! * invScale;
      bz[j] = bz[j]! * invScale;
    }
  }

  function support(dx: number, dz: number): IMinkowskiVertex {
    let bestA: number = 0;
    let bestDotA: number = ax[0]! * dx + az[0]! * dz;
    for (let i: number = 1; i < nA; ++i) {
      const d: number = ax[i]! * dx + az[i]! * dz;
      if (d > bestDotA) {
        bestDotA = d;
        bestA = i;
      }
    }
    const ndx: number = -dx;
    const ndz: number = -dz;
    let bestB: number = 0;
    let bestDotB: number = bx[0]! * ndx + bz[0]! * ndz;
    for (let j: number = 1; j < nB; ++j) {
      const d: number = bx[j]! * ndx + bz[j]! * ndz;
      if (d > bestDotB) {
        bestDotB = d;
        bestB = j;
      }
    }
    return {
      x: ax[bestA]! - bx[bestB]!,
      z: az[bestA]! - bz[bestB]!,
      ia: bestA,
      ib: bestB,
    };
  }

  const s0: IMinkowskiVertex = {
    x: ax[0]! - bx[0]!,
    z: az[0]! - bz[0]!,
    ia: 0,
    ib: 0,
  };
  let vx: number = s0.x;
  let vz: number = s0.z;
  if (vx === 0 && vz === 0) return 0;

  let simplex: IMinkowskiVertex[] = [s0];
  const maxIter: number = nA + nB + 16;

  let iter: number = 0;
  for (; iter < maxIter; ++iter) {
    observe?.onIteration?.();
    const w: IMinkowskiVertex = support(-vx, -vz);
    if (w.x === 0 && w.z === 0) return 0;

    let duplicate: boolean = false;
    for (let k: number = 0; k < simplex.length; ++k) {
      if (simplex[k]!.ia === w.ia && simplex[k]!.ib === w.ib) {
        duplicate = true;
        break;
      }
    }
    if (duplicate) break;

    const vSq: number = vx * vx + vz * vz;
    const wDotV: number = w.x * vx + w.z * vz;
    if (vSq - wDotV <= 64 * Number.EPSILON * vSq) break;

    simplex.push(w);
    if (simplex.length === 2) {
      const p0: IMinkowskiVertex = simplex[0]!;
      const p1: IMinkowskiVertex = simplex[1]!;
      const c: ISegmentClosest = closestOnSegment(p0, p1);
      if (c.distSq === 0) return 0;
      if (c.keep === 1) simplex = [p0];
      else if (c.keep === 2) simplex = [p1];
      vx = c.x;
      vz = c.z;
    } else {
      const p0: IMinkowskiVertex = simplex[0]!;
      const p1: IMinkowskiVertex = simplex[1]!;
      const p2: IMinkowskiVertex = simplex[2]!;
      if (originInTriangle(p0.x, p0.z, p1.x, p1.z, p2.x, p2.z)) return 0;

      const c02: ISegmentClosest = closestOnSegment(p0, p2);
      const c12: ISegmentClosest = closestOnSegment(p1, p2);
      const c01: ISegmentClosest = closestOnSegment(p0, p1);

      let best: ISegmentClosest = c02;
      let e0: IMinkowskiVertex = p0;
      let e1: IMinkowskiVertex = p2;
      if (c12.distSq < best.distSq) {
        best = c12;
        e0 = p1;
        e1 = p2;
      }
      if (c01.distSq < best.distSq) {
        best = c01;
        e0 = p0;
        e1 = p1;
      }
      if (best.distSq === 0) return 0;
      if (best.keep === 1) simplex = [e0];
      else if (best.keep === 2) simplex = [e1];
      else simplex = [e0, e1];
      vx = best.x;
      vz = best.z;
    }
  }

  // An exhausted search has only an upper bound.
  if (iter === maxIter) return scanHullPairs(ax, az, bx, bz) * scale;
  if (simplex.length === 1) {
    const p: IMinkowskiVertex = simplex[0]!;
    return hypotBinary64(p.x, p.z) * scale;
  }
  if (scale === 1) {
    const p0: IMinkowskiVertex = simplex[0]!;
    const p1: IMinkowskiVertex = simplex[1]!;
    return segmentSegmentDistance(
      { x: ax[p0.ia]!, y: 0, z: az[p0.ia]! },
      { x: ax[p1.ia]!, y: 0, z: az[p1.ia]! },
      { x: bx[p0.ib]!, y: 0, z: bz[p0.ib]! },
      { x: bx[p1.ib]!, y: 0, z: bz[p1.ib]! },
    );
  }
  return hypotBinary64(vx, vz) * scale;
}

/**
 * Measure every pair of edges. Hulls whose edges stay apart can only meet by
 * nesting, which one vertex of each decides.
 */
function scanHullPairs(
  ax: Float64Array,
  az: Float64Array,
  bx: Float64Array,
  bz: Float64Array,
): number {
  const a: IAutoMovieVector3[] = Array.from(
    ax,
    (x: number, i: number): IAutoMovieVector3 => ({ x, y: 0, z: az[i]! }),
  );
  const b: IAutoMovieVector3[] = Array.from(
    bx,
    (x: number, i: number): IAutoMovieVector3 => ({ x, y: 0, z: bz[i]! }),
  );
  let least: number = Math.min(
    preparePointHullDistance(b)(a[0]!),
    preparePointHullDistance(a)(b[0]!),
  );
  for (let i: number = 0; i < a.length && least > 0; ++i)
    for (let j: number = 0; j < b.length; ++j)
      least = Math.min(
        least,
        segmentSegmentDistance(
          a[i]!,
          a[(i + 1) % a.length]!,
          b[j]!,
          b[(j + 1) % b.length]!,
        ),
      );
  return least;
}

function onOriginSegmentBox(
  ax: number,
  az: number,
  bx: number,
  bz: number,
): boolean {
  return (
    Math.min(ax, bx) <= 0 &&
    0 <= Math.max(ax, bx) &&
    Math.min(az, bz) <= 0 &&
    0 <= Math.max(az, bz)
  );
}

function closestOnSegment(
  p0: IMinkowskiVertex,
  p1: IMinkowskiVertex,
): ISegmentClosest {
  const dx: number = p1.x - p0.x;
  const dz: number = p1.z - p0.z;
  const lenSq: number = dx * dx + dz * dz;
  if (lenSq === 0) {
    return {
      x: p0.x,
      z: p0.z,
      distSq: p0.x * p0.x + p0.z * p0.z,
      keep: 1,
    };
  }
  const t: number = -(p0.x * dx + p0.z * dz) / lenSq;
  if (t <= 0) {
    return {
      x: p0.x,
      z: p0.z,
      distSq: p0.x * p0.x + p0.z * p0.z,
      keep: 1,
    };
  }
  if (t >= 1) {
    return {
      x: p1.x,
      z: p1.z,
      distSq: p1.x * p1.x + p1.z * p1.z,
      keep: 2,
    };
  }
  if (orient2d(p0.x, p0.z, p1.x, p1.z, 0, 0) === 0 && onOriginSegmentBox(p0.x, p0.z, p1.x, p1.z)) {
    return { x: 0, z: 0, distSq: 0, keep: 3 };
  }
  const vx: number = p0.x + t * dx;
  const vz: number = p0.z + t * dz;
  return { x: vx, z: vz, distSq: vx * vx + vz * vz, keep: 3 };
}

function originInTriangle(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  cx: number,
  cz: number,
): boolean {
  const s1: number = orient2d(ax, az, bx, bz, 0, 0);
  const s2: number = orient2d(bx, bz, cx, cz, 0, 0);
  const s3: number = orient2d(cx, cz, ax, az, 0, 0);
  if (s1 === 0 && onOriginSegmentBox(ax, az, bx, bz)) return true;
  if (s2 === 0 && onOriginSegmentBox(bx, bz, cx, cz)) return true;
  if (s3 === 0 && onOriginSegmentBox(cx, cz, ax, az)) return true;
  if (s1 === 0 && s2 === 0 && s3 === 0) return false;
  const hasNeg: boolean = s1 < 0 || s2 < 0 || s3 < 0;
  const hasPos: boolean = s1 > 0 || s2 > 0 || s3 > 0;
  return !(hasNeg && hasPos);
}
