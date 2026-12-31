import { finiteBinary64Grid } from "../binary64/finiteBinary64Grid";
import { roundMotionKeyFraction } from "../exact-polynomials/motionKeyFraction/roundMotionKeyFraction";
import type { ISeparationGap } from "../shape-separation/ISeparationGap";
import { projectTriangleGrid } from "../triangle-geometry/projectTriangleGrid";
import type { IMeshGapWitness } from "./IMeshGapWitness";

interface IExactMeshGap extends ISeparationGap {
  /** Numerators of the two surface points, with the same divisor as the gap. */
  readonly points: bigint[];
  writeFeature(witness: IMeshGapWitness): void;
}

/**
 * Resolve a mesh pair on the original coordinate grid.
 *
 * Visit constrained edge pairs first to preserve the original tie order.
 * An isolated point needs one triangle projection. Its three boundary
 * projections and the interior already cover every possible feature.
 */
export function exactMeshGap(
  a: Float64Array,
  b: Float64Array,
  marginA: number,
  marginB: number,
  places: boolean,
  edgeTies: boolean = false,
): IExactMeshGap {
  const grid: bigint[] = finiteBinary64Grid([
    a[0]!, a[1]!, a[2]!, a[3]!, a[4]!, a[5]!, a[6]!, a[7]!, a[8]!,
    b[0]!, b[1]!, b[2]!, b[3]!, b[4]!, b[5]!, b[6]!, b[7]!, b[8]!,
    1, marginA, marginB,
  ]);
  const unit: bigint = grid[18]!;
  const points: bigint[] = [];
  let kind: 0 | 1 | 2 = 0;
  let first: number = 0;
  let second: number = 0;
  let s0: bigint = 0n;
  let s1: bigint = 0n;
  let least: bigint = 0n;
  let divisor: bigint = 0n;
  function wins(distance: bigint, den: bigint): boolean {
    if (divisor !== 0n && distance * divisor >= least * den) return false;
    least = distance;
    divisor = den;
    return true;
  }
  function vertex(index: number, face: number): void {
    const data: bigint[] = [];
    for (let k: number = 0; k < 3; ++k) {
      const base: bigint = grid[face + k]!;
      data[k] = grid[index + k]! - base;
      data[3 + k] = grid[face + 3 + k]! - base;
      data[6 + k] = grid[face + 6 + k]! - base;
    }
    data[9] = unit;
    const { residual, divisor: den, s, t } = projectTriangleGrid(data);
    if (!wins(residual, den)) return;
    kind = face === 9 ? 1 : 2;
    first = index % 9;
    s0 = s;
    s1 = t;
    if (!places) return;
    for (let k: number = 0; k < 3; ++k) {
      points[(face === 9 ? 0 : 3) + k] = grid[index + k]! * den;
      points[(face === 9 ? 3 : 0) + k] =
        grid[face + k]! * den + data[3 + k]! * s + data[6 + k]! * t;
    }
  }
  function edge(i: number, j: number, k: number, l: number): boolean {
    const x: bigint = grid[i]! - grid[k]!;
    const y: bigint = grid[i + 1]! - grid[k + 1]!;
    const z: bigint = grid[i + 2]! - grid[k + 2]!;
    const u: bigint = grid[j]! - grid[i]!;
    const v: bigint = grid[j + 1]! - grid[i + 1]!;
    const w: bigint = grid[j + 2]! - grid[i + 2]!;
    const p: bigint = grid[l]! - grid[k]!;
    const q: bigint = grid[l + 1]! - grid[k + 1]!;
    const r: bigint = grid[l + 2]! - grid[k + 2]!;
    const uu: bigint = u * u + v * v + w * w;
    const vv: bigint = p * p + q * q + r * r;
    const uv: bigint = u * p + v * q + w * r;
    const ur: bigint = u * x + v * y + w * z;
    const vr: bigint = p * x + q * y + r * z;
    const rr: bigint = x * x + y * y + z * z;
    let den: bigint = uu * vv - uv * uv;
    let s: bigint = uv * vr - vv * ur;
    let t: bigint;
    // First restrict the optimal first share for the second infinite
    // line. If that optimum misses the second segment, fix its nearer
    // endpoint and project again. Parallel segments start at share zero.
    if (den === 0n || s <= 0n || s >= den) {
      const end: boolean = den > 0n && s >= den;
      den = vv || 1n;
      s = end ? den : 0n;
      t = end ? vr + uv : vr;
    } else t = uu * vr - uv * ur;
    if (vv === 0n || t < 0n || t > den) {
      const end: boolean = t > den;
      den = uu || 1n;
      t = end ? den : 0n;
      s = (end ? uv : 0n) - ur;
      if (s < 0n) s = 0n;
      if (s > den) s = den;
    }
    // A free share has zero directional derivative. Endpoint shares are
    // multiples of den, hence the quadratic residual divides exactly.
    const distance: bigint = rr * den + 2n * (s * ur - t * vr) +
      (s * s * uu + t * t * vv - 2n * s * t * uv) / den;
    if (!wins(distance, den)) return false;
    kind = 0;
    first = i;
    second = k - 9;
    s0 = s;
    s1 = t;
    // The segment minimizer already supports the four endpoints.
    // If it also supports both opposite vertices it proves the global
    // minimum, including all ties later in the feature order.
    let firstSide: bigint = 0n;
    let secondSide: bigint = 0n;
    for (let axis: number = 0; axis < 3; ++axis) {
      const start: bigint = grid[i + axis]! * (den - s) + grid[j + axis]! * s;
      const end: bigint = grid[k + axis]! * (den - t) + grid[l + axis]! * t;
      if (places) {
        points[axis] = start;
        points[axis + 3] = end;
      }
      const direction: bigint = end - start;
      firstSide += direction * (grid[9 - i - j + axis]! * den - start);
      secondSide += direction * (grid[36 - k - l + axis]! * den - end);
    }
    return firstSide <= 0n && secondSide >= 0n;
  }
  function point(i: number): boolean {
    for (let k: number = 0; k < 6; ++k)
      if (grid[i + k] !== grid[i + k + 3]) return false;
    return true;
  }
  // Packed callers can observe the edge index on a tied boundary.
  // Location queries only need the unique projected point.
  if (!edgeTies && point(0)) vertex(0, 9);
  else if (!edgeTies && point(9)) vertex(9, 0);
  else {
    for (let i: number = 0; i < 9; i += 3)
      for (let k: number = 9; k < 18; k += 3) {
        if (edge(i, i === 6 ? 0 : i + 3, k, k === 15 ? 9 : k + 3)) return result();
      }
    for (let i: number = 0; i < 9; i += 3) {
      vertex(i, 9);
      if (least === 0n) break;
      vertex(i + 9, 0);
      if (least === 0n) break;
    }
  }
  return result();

  function writeFeature(witness: IMeshGapWitness): void {
    witness.kind = kind;
    witness.i = first;
    witness.j = kind === 0 ? (first + 3) % 9 : 0;
    witness.k = kind === 0 ? second : 0;
    witness.l = kind === 0 ? (second + 3) % 9 : 0;
    const share = (numerator: bigint): number =>
      roundMotionKeyFraction({ numerator, denominator: divisor });
    witness.s0 = share(kind === 0 ? s0 : divisor - s0 - s1);
    witness.s1 = share(kind === 0 ? s1 : s0);
    witness.s2 = kind === 0 ? 0 : share(s1);
    witness.firstCorners = a;
    witness.secondCorners = b;
  }

  function result(): IExactMeshGap {
    return {
      points, writeFeature,
      squared: least * divisor,
      radius: (grid[19]! + grid[20]!) * divisor,
      denominator: unit * divisor,
      scale: 0,
    };
  }
}
