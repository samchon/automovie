import { hypotBinary64 } from "../../binary64/binary64Operations/hypotBinary64";

/**
 * Write the two axes that order the corners of a face, `u` in the first three slots and
 * `v` in the last three.
 *
 * `u` is square to the normal and to the coordinate axis nearest to its plane, and `v` is
 * the normal times `u`, so corners that run from `u` to `v` run counter clockwise seen from
 * outside. A loop starts at its corner lowest on `u`, then on `v`.
 *
 * @returns False for a normal without a direction, whose axes are zero.
 */
export function writePhysicalHullAxes(
  nx: number,
  ny: number,
  nz: number,
  axes: Float64Array,
): boolean {
  const anx: number = Math.abs(nx);
  const any: number = Math.abs(ny);
  const anz: number = Math.abs(nz);
  let ux: number;
  let uy: number;
  let uz: number;
  if (anx <= any && anx <= anz) {
    // normal x (1, 0, 0) = (0, nz, -ny)
    ux = 0;
    uy = nz;
    uz = -ny;
  } else if (any <= anz) {
    // normal x (0, 1, 0) = (-nz, 0, nx)
    ux = -nz;
    uy = 0;
    uz = nx;
  } else {
    // normal x (0, 0, 1) = (ny, -nx, 0)
    ux = ny;
    uy = -nx;
    uz = 0;
  }
  const length: number = hypotBinary64(ux, uy, uz);
  if (length === 0) {
    axes.fill(0);
    return false;
  }
  const inverse: number = 1 / length;
  ux *= inverse;
  uy *= inverse;
  uz *= inverse;
  axes[0] = ux;
  axes[1] = uy;
  axes[2] = uz;
  axes[3] = ny * uz - nz * uy;
  axes[4] = nz * ux - nx * uz;
  axes[5] = nx * uy - ny * ux;
  return true;
}
