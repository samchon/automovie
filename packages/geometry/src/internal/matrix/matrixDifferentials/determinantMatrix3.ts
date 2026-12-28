import { type IAutoMovieBinary64Dyadic } from "@automovie/interface";

import { MINIMUM_NORMAL_BINARY64 } from "../../binary64/MINIMUM_NORMAL_BINARY64";
import {
  decomposeFiniteBinary64,
  powBinary64,
} from "../../binary64/binary64Operations";
import { overflowsBinary64 } from "../../binary64/overflowsBinary64";
import { DETERMINANT_PRODUCTS } from "./DETERMINANT_PRODUCTS";
import type { IDeterminantMatrix3ExactItem } from "./IDeterminantMatrix3ExactItem";

/**
 * Compute the determinant of a row-major 3x3 matrix with its exact sign.
 *
 * The magnitude is rounded, and zero means exact cancellation. A filtered
 * binary64 sum answers when it certifies the sign; exact dyadic arithmetic
 * answers otherwise.
 *
 * Throws for a wrong length or a nonzero determinant outside the binary64
 * range.
 */
export function determinantMatrix3(matrix: readonly number[]): number {
  if (matrix.length !== 9)
    throw new Error("A complete row-major 3 by 3 matrix is required");
  const m0: number = matrix[0]!;
  const m1: number = matrix[1]!;
  const m2: number = matrix[2]!;
  const m3: number = matrix[3]!;
  const m4: number = matrix[4]!;
  const m5: number = matrix[5]!;
  const m6: number = matrix[6]!;
  const m7: number = matrix[7]!;
  const m8: number = matrix[8]!;

  const p0a: number = m0 * m4;
  const p0: number = p0a * m8;
  const p1a: number = m1 * m5;
  const p1: number = p1a * m6;
  const p2a: number = m2 * m3;
  const p2: number = p2a * m7;
  const p3a: number = m2 * m4;
  const p3: number = p3a * m6;
  const p4a: number = m1 * m3;
  const p4: number = p4a * m8;
  const p5a: number = m0 * m5;
  const p5: number = p5a * m7;

  const value: number = p0 + p1 + p2 - p3 - p4 - p5;
  const permanent: number =
    Math.abs(p0) +
    Math.abs(p1) +
    Math.abs(p2) +
    Math.abs(p3) +
    Math.abs(p4) +
    Math.abs(p5);
  // A lost intermediate product can become significant after multiplication
  // by c. A normal total permanent alone cannot bound that missing term.
  const filterSafe: boolean =
    !(m0 !== 0 && m4 !== 0 && m8 !== 0 && (Math.abs(p0a) < MINIMUM_NORMAL_BINARY64 || Math.abs(p0) < MINIMUM_NORMAL_BINARY64)) &&
    !(m1 !== 0 && m5 !== 0 && m6 !== 0 && (Math.abs(p1a) < MINIMUM_NORMAL_BINARY64 || Math.abs(p1) < MINIMUM_NORMAL_BINARY64)) &&
    !(m2 !== 0 && m3 !== 0 && m7 !== 0 && (Math.abs(p2a) < MINIMUM_NORMAL_BINARY64 || Math.abs(p2) < MINIMUM_NORMAL_BINARY64)) &&
    !(m2 !== 0 && m4 !== 0 && m6 !== 0 && (Math.abs(p3a) < MINIMUM_NORMAL_BINARY64 || Math.abs(p3) < MINIMUM_NORMAL_BINARY64)) &&
    !(m1 !== 0 && m3 !== 0 && m8 !== 0 && (Math.abs(p4a) < MINIMUM_NORMAL_BINARY64 || Math.abs(p4) < MINIMUM_NORMAL_BINARY64)) &&
    !(m0 !== 0 && m5 !== 0 && m7 !== 0 && (Math.abs(p5a) < MINIMUM_NORMAL_BINARY64 || Math.abs(p5) < MINIMUM_NORMAL_BINARY64));
  if (
    filterSafe &&
    permanent >= MINIMUM_NORMAL_BINARY64 &&
    Math.abs(value) > 64 * Number.EPSILON * permanent
  )
    return value;
  const flat: readonly number[] = [m0, m1, m2, m3, m4, m5, m6, m7, m8];
  const exact: IDeterminantMatrix3ExactItem[] = [];
  for (let i: number = 0; i < DETERMINANT_PRODUCTS.length; ++i) {
    const indices = DETERMINANT_PRODUCTS[i]!;
    const fa: number = flat[indices[0]]!;
    const fb: number = flat[indices[1]]!;
    const fc: number = flat[indices[2]]!;
    // A zero factor makes this exact product zero, even if another product
    // overflows or underflows.
    if (fa === 0 || fb === 0 || fc === 0) continue;
    const a: IAutoMovieBinary64Dyadic = decomposeFiniteBinary64(fa);
    const b: IAutoMovieBinary64Dyadic = decomposeFiniteBinary64(fb);
    const c: IAutoMovieBinary64Dyadic = decomposeFiniteBinary64(fc);
    exact.push({
      integer:
        BigInt(indices[3]) * a.significand * b.significand * c.significand,
      exponent: a.exponent + b.exponent + c.exponent,
    });
  }
  if (!exact.length) return 0;
  let exponent: number = exact[0]!.exponent;
  for (let i: number = 1; i < exact.length; ++i)
    if (exact[i]!.exponent < exponent) exponent = exact[i]!.exponent;
  let sum: bigint = 0n;
  for (let i: number = 0; i < exact.length; ++i) {
    const term: IDeterminantMatrix3ExactItem = exact[i]!;
    sum += term.integer << BigInt(term.exponent - exponent);
  }
  if (sum === 0n) return 0;
  const sign: number = sum < 0n ? -1 : 1;
  const magnitude: bigint = sum < 0n ? -sum : sum;
  const shift: number = Math.max(0, magnitude.toString(2).length - 53);
  const leading: number = Number(magnitude >> BigInt(shift));
  const power: number = exponent + shift;
  const converted: number =
    sign *
    (power < -1022
      ? leading * MINIMUM_NORMAL_BINARY64 * powBinary64(2, power + 1022)
      : leading * powBinary64(2, power));
  if (converted === 0 || overflowsBinary64(converted))
    throw new Error(
      "The nonzero determinant magnitude is outside binary64 range",
    );
  return converted;
}
