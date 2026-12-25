import { powBinary64 } from "../binary64/binary64Operations";
import { decomposeFiniteBinary64 } from "../binary64/binary64Operations/decomposeFiniteBinary64";
import { DETERMINANT_PRODUCTS } from "../matrix/matrixDifferentials/DETERMINANT_PRODUCTS";
import { PRODUCT_GRID } from "./PRODUCT_GRID";

/* Sum the actual origin tetrahedra when the direct intermediate overflows. */
export function exactSignedVolume(
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
): number {
  let sum: bigint = 0n;
  for (let index: number = 0; index < indices.length; index += 3) {
    const a: number = 3 * indices[index]!,
      b: number = 3 * indices[index + 1]!,
      c: number = 3 * indices[index + 2]!;
    const coordinates = [
      positions[a]!,
      positions[a + 1]!,
      positions[a + 2]!,
      positions[b]!,
      positions[b + 1]!,
      positions[b + 2]!,
      positions[c]!,
      positions[c + 1]!,
      positions[c + 2]!,
    ].map(decomposeFiniteBinary64);
    for (const [i, j, k, sign] of DETERMINANT_PRODUCTS) {
      const u = coordinates[i]!,
        v = coordinates[j]!,
        w = coordinates[k]!;
      const product: bigint = u.significand * v.significand * w.significand;
      if (product !== 0n)
        sum +=
          BigInt(sign) *
          (product <<
            BigInt(u.exponent + v.exponent + w.exponent - PRODUCT_GRID));
    }
  }
  if (sum === 0n) return 0;
  const magnitude: bigint = sum < 0n ? -sum : sum;
  const shift: number = Math.max(
    -1074 - PRODUCT_GRID,
    (magnitude / 6n).toString(2).length - 53,
  );
  const denominator: bigint = 6n << BigInt(shift);
  let leading: bigint = magnitude / denominator;
  const twiceRemainder: bigint = 2n * (magnitude % denominator);
  if (
    twiceRemainder > denominator ||
    (twiceRemainder === denominator && leading % 2n !== 0n)
  )
    leading++;
  return (sum < 0n ? -1 : 1) *
    Number(leading) *
    powBinary64(2, PRODUCT_GRID + shift);
}
