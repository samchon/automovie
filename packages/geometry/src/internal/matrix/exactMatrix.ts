import type { IAutoMovieBinary64Dyadic } from "@automovie/interface";

import { decomposeFiniteBinary64 } from "../binary64/binary64Operations/decomposeFiniteBinary64";
import { roundDyadicQuotient } from "../binary64/binary64Operations/roundDyadicQuotient";
import { overflowsBinary64 } from "../binary64/overflowsBinary64";

/** Evaluate a small determinant or inverse when binary64 products lose range or cancel. */
export function exactMatrix(
  values: readonly number[],
  order: 3,
  operation: "determinant",
): number;
export function exactMatrix(
  values: readonly number[],
  order: 2 | 3 | 4,
  operation: "inverse",
): number[] | null;
export function exactMatrix(
  values: readonly number[],
  order: 2 | 3 | 4,
  operation: "determinant" | "inverse",
): number | number[] | null {
  // One common binary exponent makes every minor an integer in its own power
  // of the same unit. A cofactor quotient therefore needs only one final shift.
  const parts: IAutoMovieBinary64Dyadic[] = values.map(decomposeFiniteBinary64);
  let exponent: number = 971;
  for (const part of parts)
    if (part.significand !== 0n) exponent = Math.min(exponent, part.exponent);
  const entries: bigint[] = parts.map(
    (part: IAutoMovieBinary64Dyadic): bigint =>
      part.significand << BigInt(part.exponent - exponent),
  );
  const all: number = (1 << order) - 1;
  const det: bigint = minor(entries, order, all, all);
  if (operation === "determinant") return ratio(det, 1n, order * exponent);
  if (det === 0n) return null;
  // Transposing the cofactor matrix works in either flat storage order.
  const result: number[] = [];
  for (let row: number = 0; row < order; ++row)
    for (let col: number = 0; col < order; ++col) {
      const value: bigint = minor(entries, order, all ^ (1 << col), all ^ (1 << row));
      const quotient: number = ratio((row + col) % 2 === 0 ? value : -value, det, -exponent);
      // A 2x2 inverse propagates overflowing entries. Scene transforms refuse them.
      if (order !== 2 && overflowsBinary64(quotient)) return null;
      result.push(quotient);
    }
  return result;
}

/** Expand the first remaining row. Each mask has at most four bits. */
function minor(
  entries: readonly bigint[],
  order: number,
  rows: number,
  columns: number,
): bigint {
  const row: number = 31 - Math.clz32(rows & -rows);
  const rest: number = rows & (rows - 1);
  if (rest === 0) return entries[row * order + 31 - Math.clz32(columns)]!;
  let sum: bigint = 0n;
  let positive: boolean = true;
  for (let bits: number = columns; bits !== 0; bits &= bits - 1) {
    const bit: number = bits & -bits;
    const factor: bigint = entries[row * order + 31 - Math.clz32(bit)]!;
    if (factor !== 0n)
      sum += (positive ? factor : -factor) * minor(entries, order, rest, columns ^ bit);
    positive = !positive;
  }
  return sum;
}

/** Round the absolute quotient once and restore its sign. */
function ratio(top: bigint, bottom: bigint, exponent: number): number {
  if (top === 0n) return 0;
  const magnitude: number = roundDyadicQuotient(
    { significand: top < 0n ? -top : top, exponent },
    { significand: bottom < 0n ? -bottom : bottom, exponent: 0 },
  );
  return (top < 0n) === (bottom < 0n) ? magnitude : -magnitude;
}
