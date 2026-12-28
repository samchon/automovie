import type { IAutoMovieBinary64Dyadic } from "@automovie/interface";

import { decomposeFiniteBinary64 } from "./binary64Operations/decomposeFiniteBinary64";

/**
 * Exact integer 3x3 lifted incircle determinant on the finest common dyadic
 * grid of the eight finite binary64 coordinates, returning `{ det, exponent }`
 * such that the exact mathematical value of `incircle(a, b, c, d)` is
 * `det * 2^exponent`.
 */
export function exactIncircleBigInt(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
  dx: number,
  dy: number,
): { readonly det: bigint; readonly exponent: number } {
  const parts: readonly IAutoMovieBinary64Dyadic[] = [
    decomposeFiniteBinary64(ax),
    decomposeFiniteBinary64(ay),
    decomposeFiniteBinary64(bx),
    decomposeFiniteBinary64(by),
    decomposeFiniteBinary64(cx),
    decomposeFiniteBinary64(cy),
    decomposeFiniteBinary64(dx),
    decomposeFiniteBinary64(dy),
  ];
  let common: number = Infinity;
  for (let i: number = 0; i < 8; ++i) {
    const p: IAutoMovieBinary64Dyadic = parts[i]!;
    if (p.significand !== 0n && p.exponent < common) common = p.exponent;
  }
  if (common === Infinity) return { det: 0n, exponent: 0 };
  const s = (i: number): bigint => {
    const p: IAutoMovieBinary64Dyadic = parts[i]!;
    return p.significand === 0n
      ? 0n
      : p.significand << BigInt(p.exponent - common);
  };
  const dX: bigint = s(6);
  const dY: bigint = s(7);
  const adx: bigint = s(0) - dX;
  const ady: bigint = s(1) - dY;
  const bdx: bigint = s(2) - dX;
  const bdy: bigint = s(3) - dY;
  const cdx: bigint = s(4) - dX;
  const cdy: bigint = s(5) - dY;

  const alift: bigint = adx * adx + ady * ady;
  const blift: bigint = bdx * bdx + bdy * bdy;
  const clift: bigint = cdx * cdx + cdy * cdy;

  const det: bigint =
    alift * (bdx * cdy - cdx * bdy) +
    blift * (cdx * ady - adx * cdy) +
    clift * (adx * bdy - bdx * ady);
  return { det, exponent: 4 * common };
}
