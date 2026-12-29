import { adjacentFloat64 } from "../binary64/binary64Operations/adjacentFloat64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { powBinary64 } from "../binary64/binary64Operations/powBinary64";
import { roundDyadicQuotient } from "../binary64/binary64Operations/roundDyadicQuotient";
import { finiteBinary64Grid } from "../binary64/finiteBinary64Grid";
import { integerSqrt } from "../exact-polynomials/motionKeyFraction/integerSqrt";
import type { ISeparationWorkspace } from "./ISeparationWorkspace";

/**
 * Enclose the distance of two placed centres less both radii.
 *
 * The broad phase needs only a lower bound. The solid query also needs
 * an upper bound for breaches and the nearest binary64 signed distance.
 *
 * @param placedA Packed translation and quaternion for each placement of A.
 * @param atA First coordinate of the placement of A. Likewise for B.
 * @param a Local centres, with A's first coordinate at i and B's at j in b.
 * @param broadDistance A rounded centre distance from the two quaternion
 *   turns for a lower bound only. Omit it to compute both endpoints.
 * @param witness Optional scratch for the direction from A to B, a flag
 *   for distinct centres, and the world centre of A.
 */
export function boundSphereSeparation(
  placedA: Float64Array,
  atA: number,
  placedB: Float64Array,
  atB: number,
  a: Float64Array,
  i: number,
  b: Float64Array,
  j: number,
  radiusA: number,
  radiusB: number,
  out: ISeparationWorkspace["sphere"],
  broadDistance?: number,
  witness?: Float64Array,
): void {
  const centred: boolean =
    a[i] === 0 && a[i + 1] === 0 && a[i + 2] === 0 &&
    b[j] === 0 && b[j + 1] === 0 && b[j + 2] === 0;
  const dx: number = placedB[atB]! - placedA[atA]!;
  const dy: number = placedB[atB + 1]! - placedA[atA + 1]!;
  const dz: number = placedB[atB + 2]! - placedA[atA + 2]!;
  if (centred && ((dx === 0 && dy === 0) || (dz === 0 && (dx === 0 || dy === 0)))) {
    const axis: number = dx !== 0 ? 0 : dy !== 0 ? 1 : 2;
    const x: number = placedA[atA + axis]!;
    const y: number = placedB[atB + axis]!;
    const high: number = Math.max(x, y);
    const low: number = Math.min(x, y);
    const distance: number = high - low;
    // FastTwoSum recovers the translation bit that a later subtraction
    // can expose, e.g. 1 + 2^-53 minus two eighths.
    if (distance < Infinity) {
      const shift: number = Math.abs(high) >= Math.abs(low)
        ? (high - distance) - low
        : high - (low + distance);
      const large: number = Math.max(radiusA, radiusB);
      const small: number = Math.min(radiusA, radiusB);
      const first: number = distance - large;
      const gap: number = first - small;
      if (gap > -Infinity) {
        const head: number = distance >= large
          ? (distance - first) - large
          : distance - (large + first);
        const tail: number = Math.abs(first) >= small
          ? (first - gap) - small
          : first - (small + gap);
        const lo: number = lowerSum(shift, lowerSum(head, tail));
        const hi: number = upperSum(shift, upperSum(head, tail));
        if (lo === hi || broadDistance !== undefined) {
          out.near = lowerSum(gap, lo);
          out.far = upperSum(gap, hi);
          if (broadDistance === undefined) out.distance = gap + lo;
          if (witness) {
            witness[0] = distance === 0 ? -1 : dx / distance;
            witness[1] = distance === 0 ? 0 : dy / distance;
            witness[2] = distance === 0 ? 0 : dz / distance;
            witness[3] = distance;
            witness[4] = placedA[atA]!;
            witness[5] = placedA[atA + 1]!;
            witness[6] = placedA[atA + 2]!;
          }
          return;
        }
      }
    }
  }

  if (broadDistance !== undefined) {
    // Each unit-quaternion turn has two cross products and three
    // additions per component. As in planeOffset, allow 16 eps times
    // the local one-norm per component. Double that for the vector
    // norm, then allow for both differences, their sum and the three
    // ulps of hypot. The absolute term covers gradual underflow.
    const scale: number = Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz)) +
      Math.abs(a[i]!) + Math.abs(a[i + 1]!) + Math.abs(a[i + 2]!) +
      Math.abs(b[j]!) + Math.abs(b[j + 1]!) + Math.abs(b[j + 2]!);
    // A difference or norm may overflow before the offsets cancel.
    if (scale < Infinity && broadDistance < Infinity) {
      const error: number = 64 * (Number.EPSILON * scale + Number.MIN_VALUE);
      const distance: number = Math.max(0, lowerSum(broadDistance, -error));
      out.near = lowerSum(lowerSum(distance, -radiusA), -radiusB);
      return;
    }
  }

  // In grid units the rotated centre has denominator unit^3. Keep the
  // origin and offset separate until after the cross products.
  const grid: bigint[] = finiteBinary64Grid([
    1, radiusA, radiusB,
    placedA[atA]!, placedA[atA + 1]!, placedA[atA + 2]!,
    placedB[atB]!, placedB[atB + 1]!, placedB[atB + 2]!,
    ...(centred ? [] : [
      a[i]!, a[i + 1]!, a[i + 2]!,
      placedA[atA + 3]!, placedA[atA + 4]!, placedA[atA + 5]!, placedA[atA + 6]!,
      b[j]!, b[j + 1]!, b[j + 2]!,
      placedB[atB + 3]!, placedB[atB + 4]!, placedB[atB + 5]!, placedB[atB + 6]!,
    ]),
  ]);
  const unit: bigint = grid[0]!;
  const factor: bigint = centred ? 1n : unit * unit;
  const radius: bigint = (grid[1]! + grid[2]!) * factor;
  const scale: number = 1 - (unit * factor).toString(2).length;
  let squared: bigint = 0n;
  const offsets: bigint[] | undefined = witness ? [] : undefined;
  for (let axis: number = 0; axis < 3; ++axis) {
    const first: bigint = grid[3 + axis]! * factor + (centred ? 0n : rotated(9, axis));
    const difference: bigint = grid[6 + axis]! * factor + (centred ? 0n : rotated(16, axis)) - first;
    if (witness) {
      offsets!.push(difference);
      witness[4 + axis] = centred ? placedA[atA + axis]! : dyadic(first, scale);
    }
    squared += difference * difference;
  }
  if (witness && offsets) {
    // Scale the exact displacement before converting. Even a subnormal
    // separation has a usable direction after translation cancellation.
    const power: number = -((squared.toString(2).length + 1) >> 1);
    const x: number = dyadic(offsets[0]!, power);
    const y: number = dyadic(offsets[1]!, power);
    const z: number = dyadic(offsets[2]!, power);
    const length: number = hypotBinary64(x, y, z);
    witness[0] = length === 0 ? -1 : x / length;
    witness[1] = length === 0 ? 0 : y / length;
    witness[2] = length === 0 ? 0 : z / length;
    witness[3] = length;
  }
  const delta: bigint = squared - radius * radius;
  if (delta === 0n) {
    out.near = 0;
    out.far = 0;
    out.distance = 0;
    return;
  }
  // In grid units |gap| = |delta| / (sqrt(squared) + radius).
  // For d numerator bits and b bits in the larger denominator term
  // this exceeds 2^(d-b-2). Retain a guard bit below the 53 bits of
  // the gap, down to half a subnormal step. Every rounding midpoint
  // then lies on the grid, even after near-total cancellation.
  const d: number = (delta < 0n ? -delta : delta).toString(2).length;
  const bBits: number = Math.max(
    // The squared grid has fewer than 2 * (3 * 1074 + 1024 + 8) bits.
    (squared.toString(2).length + 1) >> 1,
    radius.toString(2).length,
  );
  const extra: number = Math.max(0, Math.min(1075 + scale, 55 + bBits - d));
  const shift: bigint = BigInt(extra);
  const exponent: number = scale - extra;
  const scaled: bigint = squared << (2n * shift);
  const root: bigint = integerSqrt(scaled);
  const gap: bigint = root - (radius << shift);
  const integral: boolean = root * root === scaled;
  // The integer square root gives the floor of the signed gap. For
  // negative gaps use the magnitude toward zero to select the spacing
  // when the floor lands exactly on a power of two.
  const magnitude: bigint = gap < 0n ? (integral ? -gap : -gap - 1n) : gap;
  const drop: number = Math.max(
    1, magnitude.toString(2).length - 53, -1074 - exponent,
  );
  const low: bigint = gap >> BigInt(drop);
  const remainder: bigint = gap - (low << BigInt(drop));
  const step: number = powBinary64(2, exponent + drop);
  const lower: number = Number(low) * step;
  const upper: number = integral && remainder === 0n ? lower : Number(low + 1n) * step;
  // A finite gap can overflow its nearest binary64 value.
  out.near = lower === Infinity ? Number.MAX_VALUE : lower;
  out.far = upper === -Infinity ? -Number.MAX_VALUE : upper;
  const half: bigint = 1n << BigInt(drop - 1);
  const roundUp: boolean = remainder > half ||
    (remainder === half && (!integral || (low & 1n) !== 0n));
  out.distance = roundUp ? upper : lower;

  function rotated(base: number, axis: number): bigint {
    const next: number = (axis + 1) % 3;
    const last: number = (axis + 2) % 3;
    const q: number = base + 3;
    return grid[base + axis]! * factor + grid[q + 3]! * cross(axis) +
      grid[q + next]! * cross(last) - grid[q + last]! * cross(next);

    function cross(k: number): bigint {
      const u: number = (k + 1) % 3;
      const v: number = (k + 2) % 3;
      return 2n * (grid[q + u]! * grid[base + v]! - grid[q + v]! * grid[base + u]!);
    }
  }
}

function dyadic(value: bigint, exponent: number): number {
  const magnitude: number = roundDyadicQuotient(
    { significand: value < 0n ? -value : value, exponent },
    { significand: 1n, exponent: 0 },
  );
  return value < 0n ? -magnitude : magnitude;
}

/** FastTwoSum leaves an exact remainder, so equality never widens a tie. */
function upperSum(a: number, b: number): number {
  const sum: number = a + b;
  if (sum === Infinity || a === -Infinity || b === -Infinity) return sum;
  if (sum === -Infinity) return -Number.MAX_VALUE;
  const low: number = Math.abs(a) >= Math.abs(b) ? (a - sum) + b : (b - sum) + a;
  if (low <= 0) return sum;
  return sum === Number.MAX_VALUE ? Infinity : adjacentFloat64(sum, true);
}

function lowerSum(a: number, b: number): number {
  const result: number = -upperSum(-a, -b);
  return result === 0 ? 0 : result;
}
