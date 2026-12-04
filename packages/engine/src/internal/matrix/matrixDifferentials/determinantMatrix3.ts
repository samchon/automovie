import { type IAutoMovieBinary64Dyadic } from "@automovie/interface";
import { decomposeFiniteBinary64 } from "../../binary64/binary64Operations";
import { AutoMovieEngineMath } from "../../../math/AutoMovieEngineMath";

const DETERMINANT_PRODUCTS: readonly (readonly [
  number,
  number,
  number,
  number,
])[] = [
  [0, 4, 8, 1],
  [1, 5, 6, 1],
  [2, 3, 7, 1],
  [2, 4, 6, -1],
  [1, 3, 8, -1],
  [0, 5, 7, -1],
];

interface IDeterminantMatrix3ExactItem {
  integer: bigint;
  exponent: number;
}

/**
 * Evaluate the determinant of a finite row-major 3 by 3 matrix.
 *
 * The returned binary64 value preserves the sign of the exact determinant of
 * the supplied numbers. The magnitude is approximate. Zero means exact
 * cancellation.
 *
 * @param matrix Nine finite components in row-major order.
 * @returns The signed determinant in cubed input units for a common unit.
 * @throws Error for an incorrect length, or a determinant that is zero or
 *   overflows.
 */
export function determinantMatrix3(matrix: readonly number[]): number {
  if (matrix.length !== 9)
    throw new Error("A complete row-major 3 by 3 matrix is required");
  let value: number = 0,
    permanent: number = 0;
  const minimumNormal: number = 2 ** -1022;
  let filterSafe: boolean = true;
  for (const indices of DETERMINANT_PRODUCTS) {
    const a: number = matrix[indices[0]],
      b: number = matrix[indices[1]],
      c: number = matrix[indices[2]];
    const pair: number = a * b,
      product: number = pair * c;
    value += indices[3] * product;
    permanent += Math.abs(product);
    // A lost intermediate product can become significant after multiplication
    // by c. A normal total permanent alone cannot bound that missing term.
    if (
      a !== 0 &&
      b !== 0 &&
      c !== 0 &&
      (Math.abs(pair) < minimumNormal || Math.abs(product) < minimumNormal)
    )
      filterSafe = false;
  }
  if (
    filterSafe &&
    permanent >= minimumNormal &&
    Math.abs(value) > 64 * Number.EPSILON * permanent
  )
    return value;
  const exact: IDeterminantMatrix3ExactItem[] = [];
  for (const indices of DETERMINANT_PRODUCTS) {
    // A zero factor makes this exact product zero, even if another product
    // overflows or underflows.
    if (
      matrix[indices[0]] === 0 ||
      matrix[indices[1]] === 0 ||
      matrix[indices[2]] === 0
    )
      continue;
    const a: IAutoMovieBinary64Dyadic =
      decomposeFiniteBinary64(matrix[indices[0]]);
    const b: IAutoMovieBinary64Dyadic =
      decomposeFiniteBinary64(matrix[indices[1]]);
    const c: IAutoMovieBinary64Dyadic =
      decomposeFiniteBinary64(matrix[indices[2]]);
    exact.push({
      integer:
        BigInt(indices[3]) * a.significand * b.significand * c.significand,
      exponent: a.exponent + b.exponent + c.exponent,
    });
  }
  if (!exact.length) return 0;
  const exponent: number = Math.min(
    ...exact.map(
      (term: IDeterminantMatrix3ExactItem): number => term.exponent,
    ),
  );
  const sum: bigint = exact.reduce(
    (total: bigint, term: IDeterminantMatrix3ExactItem): bigint =>
      total + (term.integer << BigInt(term.exponent - exponent)),
    0n,
  );
  if (sum === 0n) return 0;
  const sign: number = sum < 0n ? -1 : 1;
  const magnitude: bigint = sum < 0n ? -sum : sum;
  const shift: number = Math.max(0, magnitude.toString(2).length - 53);
  const leading: number = Number(magnitude >> BigInt(shift));
  const power: number = exponent + shift;
  const converted: number =
    sign *
    (power < -1022
      ? leading * 2 ** -1022 * 2 ** (power + 1022)
      : leading * 2 ** power);
  if (converted === 0 || AutoMovieEngineMath.overflowsBinary64(converted))
    throw new Error(
      "The nonzero determinant magnitude is outside binary64 range",
    );
  return converted;
}
