import type { IAutoMovieBinary64Dyadic } from "@automovie/interface";

import { decomposeFiniteBinary64 } from "./binary64Operations/decomposeFiniteBinary64";

/**
 * Exact integer 4x4 lifted insphere determinant on the finest common dyadic
 * grid of the fifteen finite binary64 coordinates, returning `{ det, exponent }`
 * such that the exact mathematical value of `insphere(a, b, c, d, e)` is
 * `det * 2^exponent`.
 */
export function exactInsphereBigInt(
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
  ex: number,
  ey: number,
  ez: number,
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
    decomposeFiniteBinary64(ex),
    decomposeFiniteBinary64(ey),
    decomposeFiniteBinary64(ez),
  ];
  let common: number = Infinity;
  for (let i: number = 0; i < 15; ++i) {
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
  const eX: bigint = s(12);
  const eY: bigint = s(13);
  const eZ: bigint = s(14);
  const aex: bigint = s(0) - eX;
  const aey: bigint = s(1) - eY;
  const aez: bigint = s(2) - eZ;
  const bex: bigint = s(3) - eX;
  const bey: bigint = s(4) - eY;
  const bez: bigint = s(5) - eZ;
  const cex: bigint = s(6) - eX;
  const cey: bigint = s(7) - eY;
  const cez: bigint = s(8) - eZ;
  const dex: bigint = s(9) - eX;
  const dey: bigint = s(10) - eY;
  const dez: bigint = s(11) - eZ;

  const ab: bigint = aex * bey - bex * aey;
  const bc: bigint = bex * cey - cex * bey;
  const cd: bigint = cex * dey - dex * cey;
  const da: bigint = dex * aey - aex * dey;
  const ac: bigint = aex * cey - cex * aey;
  const bd: bigint = bex * dey - dex * bey;

  const alift: bigint = aex * aex + aey * aey + aez * aez;
  const blift: bigint = bex * bex + bey * bey + bez * bez;
  const clift: bigint = cex * cex + cey * cey + cez * cez;
  const dlift: bigint = dex * dex + dey * dey + dez * dez;

  const det: bigint =
    dlift * (aez * bc - bez * ac + cez * ab) -
    clift * (dez * ab + aez * bd + bez * da) +
    (blift * (cez * da + dez * ac + aez * cd) -
      alift * (bez * cd - cez * bd + dez * bc));
  return { det, exponent: 5 * common };
}
