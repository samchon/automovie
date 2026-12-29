import type { ILoftCollarVertex } from "./ILoftCollarVertex";

/**
 * Stitch two disjoint simple closed boundary rings `lower` (`A`, length `m`)
 * and `upper` (`B`, length `n`) on a certified single-leaf loft tube with
 * strictly increasing circumferential `turn` and `lower` below `upper` in
 * `station`.
 *
 * Cuts the annulus along the closest visible `(A_i, B_j)` span, walks each
 * ring once merging lesser next turn (lower first on ties), and emits exactly
 * `m + n` triangles reusing existing vertex IDs:
 * - advancing `A` emits `(A_i, A_{i+1}, B_j)`,
 * - advancing `B` emits `(A_i, B_{j+1}, B_j)`,
 * or both reversed together when `reverseWinding` is true.
 *
 * Returns `null` if either ring is invalid, turns are not strictly monotone,
 * any emitted triangle has nonpositive 2D chart orientation, any span repeats
 * before closure, or any lifted 3D face is degenerate or opposes its vertex
 * normals.
 */
export function stitchLoftCollar(
  lower: readonly ILoftCollarVertex[],
  upper: readonly ILoftCollarVertex[],
  positions: ArrayLike<number>,
  normals: ArrayLike<number>,
  reverseWinding: boolean = false,
): Int32Array | null {
  const m: number = lower.length;
  const n: number = upper.length;
  if (m < 3 || n < 3) return null;

  const seenIds: Set<number> = new Set();
  for (let i: number = 0; i < m; ++i) {
    const id: number = lower[i]!.id;
    if (seenIds.has(id)) return null;
    seenIds.add(id);
  }
  for (let j: number = 0; j < n; ++j) {
    const id: number = upper[j]!.id;
    if (seenIds.has(id)) return null;
    seenIds.add(id);
  }

  // Unwrap both rings into strictly increasing turns over exactly one period (+1).
  const uA: Float64Array = new Float64Array(m + 1);
  const sA: Float64Array = new Float64Array(m + 1);
  const idA: Int32Array = new Int32Array(m + 1);
  if (!unwrapRing(lower, uA, sA, idA)) return null;

  const rawUB: Float64Array = new Float64Array(n + 1);
  const rawSB: Float64Array = new Float64Array(n + 1);
  const rawIdB: Int32Array = new Int32Array(n + 1);
  if (!unwrapRing(upper, rawUB, rawSB, rawIdB)) return null;

  // Choose the upper start index whose turn lies closest to `uA[0]` modulo 1.
  const baseTurn: number = uA[0]!;
  let bestStart: number = 0;
  let bestGap: number = Infinity;
  let bestShift: number = 0;
  for (let j: number = 0; j < n; ++j) {
    const shift: number = Math.round(baseTurn - rawUB[j]!);
    const gap: number = Math.abs(rawUB[j]! + shift - baseTurn);
    if (gap < bestGap) {
      bestGap = gap;
      bestStart = j;
      bestShift = shift;
    }
  }

  // Rotate `upper` to start at `bestStart` and align its unwrapped turns to `uA[0]`.
  const uB: Float64Array = new Float64Array(n + 1);
  const sB: Float64Array = new Float64Array(n + 1);
  const idB: Int32Array = new Int32Array(n + 1);
  for (let k: number = 0; k < n; ++k) {
    const src: number = bestStart + k;
    const wrapped: boolean = src >= n;
    const idx: number = wrapped ? src - n : src;
    uB[k] = rawUB[idx]! + bestShift + (wrapped ? 1 : 0);
    sB[k] = rawSB[idx]!;
    idB[k] = rawIdB[idx]!;
  }
  uB[n] = uB[0]! + 1;
  sB[n] = sB[0]!;
  idB[n] = idB[0]!;

  // Verify the cut span `(A_0, B_0)` is strictly rising in station and monotonic.
  for (let k: number = 0; k < n; ++k) {
    if (!(uB[k + 1]! > uB[k]!)) return null;
  }

  // Track visited `(i % m, j % n)` spans to reject any repeated span before final closure.
  const visitedSpans: Uint8Array = new Uint8Array(m * n);
  visitedSpans[0] = 1;

  const totalFaces: number = m + n;
  const out: Int32Array = new Int32Array(3 * totalFaces);
  let write: number = 0;
  let i: number = 0;
  let j: number = 0;

  while (i < m || j < n) {
    const preferA: boolean =
      i === m
        ? false
        : j === n
          ? true
          : uA[i + 1]! <= uB[j + 1]!;
    const tryStep = (advanceA: boolean): boolean => {
      if (advanceA ? i === m : j === n) return false;
      const nextI: number = advanceA ? i + 1 : i;
      const nextJ: number = advanceA ? j : j + 1;
      const isClosure: boolean = nextI === m && nextJ === n;
      const spanKey: number = (nextI % m) * n + (nextJ % n);
      if (!isClosure) {
        if (visitedSpans[spanKey] !== 0) return false;
      } else if (spanKey !== 0) {
        return false;
      }
      const det: number = advanceA
        ? chartDeterminant(uA[i]!, sA[i]!, uA[i + 1]!, sA[i + 1]!, uB[j]!, sB[j]!)
        : chartDeterminant(uA[i]!, sA[i]!, uB[j + 1]!, sB[j + 1]!, uB[j]!, sB[j]!);
      if (!(det > 0)) return false;
      const v0: number = idA[i]!;
      const v1: number = advanceA ? idA[i + 1]! : idB[j + 1]!;
      const v2: number = idB[j]!;
      const a: number = v0;
      const b: number = reverseWinding ? v2 : v1;
      const c: number = reverseWinding ? v1 : v2;
      if (!facesOutward3D(positions, normals, a, b, c)) return false;
      if (!isClosure) visitedSpans[spanKey] = 1;
      out[write++] = a;
      out[write++] = b;
      out[write++] = c;
      i = nextI;
      j = nextJ;
      return true;
    };
    if (!tryStep(preferA) && !tryStep(!preferA)) return null;
  }

  return write === 3 * totalFaces ? out : null;
}

function unwrapRing(
  ring: readonly ILoftCollarVertex[],
  outU: Float64Array,
  outS: Float64Array,
  outId: Int32Array,
): boolean {
  const len: number = ring.length;
  let prevRaw: number = ring[0]!.turn;
  if (!(prevRaw > -Infinity && prevRaw < Infinity)) return false;
  let wrap: number = 0;
  let prevU: number = prevRaw;
  outU[0] = prevU;
  outS[0] = ring[0]!.station;
  outId[0] = ring[0]!.id;
  if (!(outS[0]! > -Infinity && outS[0]! < Infinity)) return false;
  for (let k: number = 1; k < len; ++k) {
    const raw: number = ring[k]!.turn;
    const st: number = ring[k]!.station;
    if (!(raw > -Infinity && raw < Infinity) || !(st > -Infinity && st < Infinity))
      return false;
    const delta: number = raw - prevRaw;
    if (delta <= -0.5) wrap += 1;
    else if (delta >= 0.5) return false;
    const u: number = raw + wrap;
    if (!(u > prevU)) return false;
    outU[k] = u;
    outS[k] = st;
    outId[k] = ring[k]!.id;
    prevRaw = raw;
    prevU = u;
  }
  const endU: number = outU[0]! + 1;
  if (!(endU > prevU)) return false;
  outU[len] = endU;
  outS[len] = outS[0]!;
  outId[len] = outId[0]!;
  return true;
}

/**
 * Signed 2D orientation determinant `((u1 - u0) * (s2 - s0)) - ((s1 - s0) * (u2 - u0))`
 * certified strictly positive above binary64 rounding error.
 */
function chartDeterminant(
  u0: number,
  s0: number,
  u1: number,
  s1: number,
  u2: number,
  s2: number,
): number {
  const du1: number = u1 - u0;
  const ds1: number = s1 - s0;
  const du2: number = u2 - u0;
  const ds2: number = s2 - s0;
  const p1: number = du1 * ds2;
  const p2: number = ds1 * du2;
  const det: number = p1 - p2;
  const errBound: number = 16 * Number.EPSILON * (Math.abs(p1) + Math.abs(p2));
  return det > errBound ? det : 0;
}

/**
 * Verify that the 3D triangle `(a, b, c)` is nondegenerate and faces outward
 * along the sum of its three vertex normals.
 */
function facesOutward3D(
  positions: ArrayLike<number>,
  normals: ArrayLike<number>,
  a: number,
  b: number,
  c: number,
): boolean {
  const oa: number = 3 * a;
  const ob: number = 3 * b;
  const oc: number = 3 * c;
  const ux: number = positions[ob]! - positions[oa]!;
  const uy: number = positions[ob + 1]! - positions[oa + 1]!;
  const uz: number = positions[ob + 2]! - positions[oa + 2]!;
  const vx: number = positions[oc]! - positions[oa]!;
  const vy: number = positions[oc + 1]! - positions[oa + 1]!;
  const vz: number = positions[oc + 2]! - positions[oa + 2]!;
  const cx: number = uy * vz - uz * vy;
  const cy: number = uz * vx - ux * vz;
  const cz: number = ux * vy - uy * vx;
  const area2: number = cx * cx + cy * cy + cz * cz;
  if (!(area2 > 0)) return false;
  const nx: number = normals[oa]! + normals[ob]! + normals[oc]!;
  const ny: number = normals[oa + 1]! + normals[ob + 1]! + normals[oc + 1]!;
  const nz: number = normals[oa + 2]! + normals[ob + 2]! + normals[oc + 2]!;
  return cx * nx + cy * ny + cz * nz > 0;
}
