import type { IAutoMovieVector3 } from "@automovie/interface";

import { powBinary64 } from "../binary64/binary64Operations/powBinary64";
import { roundDyadicQuotient } from "../binary64/binary64Operations/roundDyadicQuotient";
import { integerSqrt } from "../exact-polynomials/motionKeyFraction/integerSqrt";
import type { ISeparationWorkspace } from "./ISeparationWorkspace";
import type { ISphereSeparationGrid } from "./ISphereSeparationGrid";

/** Round the signed gap once and write both supports only after strict admission. */
export function roundSeparationGrid(
  { grid, radius, squared, scale, denominator, interior, direction, several }: ISphereSeparationGrid,
  out: ISeparationWorkspace["sphere"],
  within: number,
  witness?: Float64Array,
  midpoint?: IAutoMovieVector3,
): void {
  const delta: bigint = squared - radius * radius;
  if (!interior && radius >= 0n && delta === 0n) {
    out.near = 0;
    out.far = 0;
    out.distance = 0;
    if (witness && 0 < within) writePoints(witness, radius, squared, 0n);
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
  const guard: number = interior || radius < 0n ? 55 - bBits : 55 + bBits - d;
  // Share the root with the witnesses. Eleven guard bits keep its
  // relative truncation below 2^-63 even for tiny displacements.
  const divisionBits: number = denominator === 1n ? 0 : denominator.toString(2).length;
  const extra: number = Math.max(
    0, Math.min(1075 + scale, guard + divisionBits),
    witness && squared !== 0n ? 64 - rootBits : 0,
  );
  const shift: bigint = BigInt(extra);
  const exponent: number = scale - extra;
  const scaled: bigint = squared << (2n * shift);
  const root: bigint = integerSqrt(scaled);
  // Floor after the rational projection as well. BigInt division alone
  // truncates a negative gap toward zero.
  const perfect: boolean = root * root === scaled;
  // For an interior projection floor(-sqrt(s)) is -ceil(sqrt(s)).
  const signed: bigint = interior ? -root - (perfect ? 0n : 1n) : root;
  const raw: bigint = signed - (radius << shift);
  const gap: bigint = raw < 0n ? -((-raw + denominator - 1n) / denominator) : raw / denominator;
  const integral: boolean = gap * denominator === raw && perfect;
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
  if (witness && out.near < within) writePoints(witness, root, scaled, shift);

  function writePoints(
    points: Float64Array,
    length: bigint,
    square: bigint,
    bits: bigint,
  ): void {
    if (direction) {
      const norm: bigint = direction.reduce((sum, v) => sum + v * v, 0n);
      const target: bigint = norm << 128n;
      // Clipping can rescale the gap, and a coincident pair may use
      // an independent normal. Only share a root of the same square.
      if (norm === squared && bits >= 64n) length >>= bits - 64n;
      else if (norm === squared && length >= 1n << 63n) {
        // For r = floor(sqrt(square)), one Newton step at k more bits
        // overshoots by 2^k (sqrt(square) - r)^2 / (2r) < 1.
        // Flooring the step therefore needs at most one correction.
        const k: bigint = 64n - bits;
        const estimate: bigint = ((length << k) + (square << k) / length) >> 1n;
        length = estimate * estimate > target ? estimate - 1n : estimate;
      } else length = integerSqrt(target);
      bits = 64n;
      square = target;
    }
    // Coincident centres admit every normal. Use the same -x as on the axis path.
    const divisor: bigint = length === 0n ? 1n : length;
    points[3] = several || length === 0n ? 0 : 1;
    for (let k: number = 0; k < 3; ++k) {
      const first: bigint = grid[3 + k]!;
      const second: bigint = grid[6 + k]!;
      const offset: bigint = length === 0n
        ? (k === 0 ? -1n : 0n)
        : (direction ? direction[k]! : interior ? first - second : second - first) << bits;
      points[k] = quotient(offset, divisor, 0);
      points[4 + k] = surface(first, grid[1]! * offset);
      points[7 + k] = surface(second, -grid[2]! * offset);
      // Average both affine numerators on their common grid. Dividing
      // the rounded supports by two loses half-tick contacts.
      if (midpoint)
        midpoint[k === 0 ? "x" : k === 1 ? "y" : "z"] =
          surface(first + second, (grid[1]! - grid[2]!) * offset, scale - 1);
    }

    function surface(centre: bigint, radial: bigint, unit: number = scale): number {
      // Rationalize c + r / sqrt(s) when its terms oppose. This keeps
      // the cancelling numerator exact even if the root was truncated.
      if (length !== 0n && centre * radial < 0n) {
        const numerator: bigint = centre * centre * square - radial * radial;
        const conjugate: bigint = (centre * square - radial * length) * denominator;
        return conjugate < 0n
          ? quotient(-numerator, -conjugate, unit)
          : quotient(numerator, conjugate, unit);
      }
      return quotient(centre * divisor + radial, divisor * denominator, unit);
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
