import { SHEWCHUK_EPSILON } from "./shewchuk/SHEWCHUK_EPSILON";

const ERROR_BOUND: number = (7 + 56 * SHEWCHUK_EPSILON) * SHEWCHUK_EPSILON;

/**
 * The first stage of `orient3d` alone: its determinant when plain arithmetic
 * already settles the sign, and zero when it does not.
 *
 * A test that needs several signs to agree reads the settled ones first, and
 * pays for the exact sign of the others only when none of those disagrees.
 *
 * @reference [robust-predicates](https://github.com/mourner/robust-predicates): the
 * first stage of the test, `src/orient3d.js:187-220` at 4b3c7422fd (Unlicense / Public
 * Domain)
 */
export function orient3dFilter(
  a: readonly number[],
  b: readonly number[],
  c: readonly number[],
  d: readonly number[],
): number {
  const dx: number = d[0]!;
  const dy: number = d[1]!;
  const dz: number = d[2]!;
  const adx: number = a[0]! - dx;
  const bdx: number = b[0]! - dx;
  const cdx: number = c[0]! - dx;
  const ady: number = a[1]! - dy;
  const bdy: number = b[1]! - dy;
  const cdy: number = c[1]! - dy;
  const adz: number = a[2]! - dz;
  const bdz: number = b[2]! - dz;
  const cdz: number = c[2]! - dz;
  const bdxcdy: number = bdx * cdy;
  const cdxbdy: number = cdx * bdy;
  const cdxady: number = cdx * ady;
  const adxcdy: number = adx * cdy;
  const adxbdy: number = adx * bdy;
  const bdxady: number = bdx * ady;
  const det: number =
    adz * (bdxcdy - cdxbdy) +
    bdz * (cdxady - adxcdy) +
    cdz * (adxbdy - bdxady);
  const bound: number =
    ERROR_BOUND *
    ((Math.abs(bdxcdy) + Math.abs(cdxbdy)) * Math.abs(adz) +
      (Math.abs(cdxady) + Math.abs(adxcdy)) * Math.abs(bdz) +
      (Math.abs(adxbdy) + Math.abs(bdxady)) * Math.abs(cdz));
  return det > bound || -det > bound ? det : 0;
}
