import { adjacentFloat64 } from "../binary64/binary64Operations/adjacentFloat64";
import { powBinary64 } from "../binary64/binary64Operations/powBinary64";
import { roundDyadicQuotient } from "../binary64/binary64Operations/roundDyadicQuotient";
import { integerSqrt } from "../exact-polynomials/motionKeyFraction/integerSqrt";
import type { ISeparationWorkspace } from "./ISeparationWorkspace";
import { sphereSeparationGrid } from "./sphereSeparationGrid";

/**
 * Enclose the distance of two placed centres less both radii.
 *
 * The broad phase needs only a lower bound. The solid query also needs
 * an upper bound for breaches and the nearest binary64 signed distance.
 *
 * @param placedA Packed translation and quaternion for each placement of A.
 * @param atA First coordinate of the placement of A. Likewise for B.
 * @param a Local centres, with A's first coordinate at i and B's at j in b.
 * @param radiusA Signed radius of A. Negate the inner radius for containment.
 * @param radiusB Signed radius of B, under the same convention.
 * @param broadDistance A rounded centre distance from the two quaternion
 *   turns for a lower bound only. Omit it to compute both endpoints.
 * @param witness Ten scratch numbers for the direction from A to B, a flag
 *   for distinct centres and both world surface points, A first.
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
      // Signed radii can overflow the gap in either direction.
      if (gap > -Infinity && gap < Infinity) {
        const head: number = distance >= Math.abs(large)
          ? (distance - first) - large
          : distance - (large + first);
        const tail: number = Math.abs(first) >= Math.abs(small)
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
            for (let k: number = 0; k < 3; ++k) {
              witness[4 + k] = placedA[atA + k]! + radiusA * witness[k]!;
              witness[7 + k] = placedB[atB + k]! - radiusB * witness[k]!;
            }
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

  const { grid, radius, squared, scale } = sphereSeparationGrid(
    placedA, atA, placedB, atB, a, i, b, j, radiusA, radiusB, centred,
  );
  const delta: bigint = squared - radius * radius;
  if (radius >= 0n && delta === 0n) {
    out.near = 0;
    out.far = 0;
    out.distance = 0;
    if (witness) writePoints(witness, radius, squared, 0n);
    return;
  }
  // In grid units |gap| = |delta| / (sqrt(squared) + radius).
  // For d numerator bits and b bits in the larger denominator term
  // this exceeds 2^(d-b-2). Retain a guard bit below the 53 bits of
  // the gap, down to half a subnormal step. Every rounding midpoint
  // then lies on the grid, even after near-total cancellation.
  const d: number = (delta < 0n ? -delta : delta).toString(2).length;
  // The squared grid has fewer than 2 * (3 * 1074 + 1024 + 8) bits.
  const rootBits: number = (squared.toString(2).length + 1) >> 1;
  const bBits: number = Math.max(rootBits, (radius < 0n ? -radius : radius).toString(2).length);
  // For a negative radius sum the gap adds magnitudes. Its leading
  // bit is at least bBits - 1 with no cancellation.
  const guard: number = radius < 0n ? 55 - bBits : 55 + bBits - d;
  // Share the root with the witnesses. Eleven guard bits keep its
  // relative truncation below 2^-63 even for tiny displacements.
  const extra: number = Math.max(
    0, Math.min(1075 + scale, guard),
    witness && squared !== 0n ? 64 - rootBits : 0,
  );
  const shift: bigint = BigInt(extra);
  const exponent: number = scale - extra;
  const scaled: bigint = squared << (2n * shift);
  const root: bigint = integerSqrt(scaled);
  if (witness) writePoints(witness, root, scaled, shift);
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

  function writePoints(
    points: Float64Array,
    length: bigint,
    square: bigint,
    bits: bigint,
  ): void {
    // Coincident centres admit every normal. Use the same -x as on the axis path.
    const divisor: bigint = length === 0n ? 1n : length;
    points[3] = length === 0n ? 0 : 1;
    for (let k: number = 0; k < 3; ++k) {
      const first: bigint = grid[3 + k]!;
      const second: bigint = grid[6 + k]!;
      const offset: bigint = length === 0n
        ? (k === 0 ? -1n : 0n)
        : (second - first) << bits;
      points[k] = quotient(offset, divisor, 0);
      points[4 + k] = surface(first, grid[1]! * offset);
      points[7 + k] = surface(second, -grid[2]! * offset);
    }

    function surface(centre: bigint, radial: bigint): number {
      // Rationalize c + r / sqrt(s) when its terms oppose. This keeps
      // the cancelling numerator exact even if the root was truncated.
      if (length !== 0n && centre * radial < 0n) {
        const numerator: bigint = centre * centre * square - radial * radial;
        const denominator: bigint = centre * square - radial * length;
        return denominator < 0n
          ? quotient(-numerator, -denominator, scale)
          : quotient(numerator, denominator, scale);
      }
      return quotient(centre * divisor + radial, divisor, scale);
    }
  }

}

function quotient(value: bigint, divisor: bigint, exponent: number): number {
  const magnitude: number = roundDyadicQuotient(
    { significand: value < 0n ? -value : value, exponent },
    { significand: divisor, exponent: 0 },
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
