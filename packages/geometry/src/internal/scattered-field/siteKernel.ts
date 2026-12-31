import { powBinary64 } from "../binary64/binary64Operations/powBinary64";
import { shewchukTwoProduct } from "../binary64/shewchuk/shewchukTwoProduct";

// Each product overwrites both words before use, without calling user code.
const PRODUCT: Float64Array = new Float64Array(2);

/**
 * Share of a site's strength at a distance in units of the reach.
 *
 * Use the same general power for pivots and cancellation-sensitive probes.
 * Otherwise evaluate the polynomial with exact product remainders. For
 * d < 1, t is at least 2^-53, so even its fifth power is normal. With
 * u = 2^-53 the discarded products of remainders and the rounding of the
 * correction together cost less than 64 u² relative to the product of the
 * rounded factors, before the final rounding.
 */
export function siteKernel(d: number, matrixRounding: boolean = false): number {
  if (d >= 1) return 0;
  if (d === 0) return 1;
  const t: number = 1 - d;
  const linear: number = 5 * d + 1;
  if (matrixRounding) return powBinary64(t, 5) * linear;

  shewchukTwoProduct(t, t, PRODUCT);
  const square: number = PRODUCT[1]!;
  const tail: number = PRODUCT[0]!;
  shewchukTwoProduct(square, square, PRODUCT);
  const fourth: number = PRODUCT[1]!;
  const lost: number = PRODUCT[0]! + (square + square) * tail;
  shewchukTwoProduct(t, linear, PRODUCT);
  const pair: number = PRODUCT[1]!;
  const correction: number = lost * pair + fourth * PRODUCT[0]!;
  shewchukTwoProduct(fourth, pair, PRODUCT);
  return PRODUCT[1]! + (PRODUCT[0]! + correction);
}
