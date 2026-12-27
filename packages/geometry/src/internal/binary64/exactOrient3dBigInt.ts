import type { IAutoMovieBinary64Dyadic } from "@automovie/interface";

import { decomposeFiniteBinary64 } from "./binary64Operations/decomposeFiniteBinary64";

/**
 * Exact integer 3x3 orientation determinant on the finest common dyadic grid of
 * the twelve finite binary64 coordinates, returning `{ det, exponent }` such
 * that the exact mathematical value of `orient3d(a, b, c, d)` is
 * `det * 2^exponent`.
 */
export function exactOrient3dBigInt(
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  cx: number,
  cy: number,
  cz: number,
  dx: number,
  dy: number,
  dz: number,
): { readonly det: bigint; readonly exponent: number } {
  const parts: readonly IAutoMovieBinary64Dyadic[] = [
    decomposeFiniteBinary64(ax),
    decomposeFiniteBinary64(ay),
    decomposeFiniteBinary64(az),
    decomposeFiniteBinary64(bx),
    decomposeFiniteBinary64(by),
    decomposeFiniteBinary64(bz),
    decomposeFiniteBinary64(cx),
    decomposeFiniteBinary64(cy),
    decomposeFiniteBinary64(cz),
    decomposeFiniteBinary64(dx),
    decomposeFiniteBinary64(dy),
    decomposeFiniteBinary64(dz),
  ];
  let common: number = Infinity;
  for (let i: number = 0; i < 12; ++i) {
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
  const dX: bigint = s(9);
  const dY: bigint = s(10);
  const dZ: bigint = s(11);
  const adx: bigint = s(0) - dX;
  const ady: bigint = s(1) - dY;
  const adz: bigint = s(2) - dZ;
  const bdx: bigint = s(3) - dX;
  const bdy: bigint = s(4) - dY;
  const bdz: bigint = s(5) - dZ;
  const cdx: bigint = s(6) - dX;
  const cdy: bigint = s(7) - dY;
  const cdz: bigint = s(8) - dZ;
  const det: bigint =
    adz * (bdx * cdy - cdx * bdy) +
    bdz * (cdx * ady - adx * cdy) +
    cdz * (adx * bdy - bdx * ady);
  return { det, exponent: 3 * common };
}
