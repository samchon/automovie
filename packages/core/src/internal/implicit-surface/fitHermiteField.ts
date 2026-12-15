import { powBinary64 } from "../binary64/binary64Operations";
import { solveFlatDenseSystem } from "../dense-linear-algebra/solveFlatDenseSystem";
import type { IHermiteField } from "./IHermiteField";

/**
 * Fit the Hermite radial basis function field that is zero at each centre
 * with the centre's normal as its gradient.
 *
 * Derived: Vaillant et al. 2013, equation 1,
 * `d(x) = sum_k alpha_k phi(||x - v_k||) + beta_k . grad phi(||x - v_k||)`
 * with `phi(r) = r^3`, whose `4m` weights solve `d(v_k) = 0` and
 * `grad d(v_k) = n_k`.
 *
 * @param centres Centres, `[x, y, z, ...]`, metres.
 * @param normals Each centre's unit outward normal, `[x, y, z, ...]`.
 * @returns The field, or null when the centres leave the system singular.
 */
export function fitHermiteField(
  centres: ArrayLike<number>,
  normals: ArrayLike<number>,
): IHermiteField | null {
  const count: number = centres.length / 3;
  const size: number = 4 * count;
  const stride: number = size + 1;
  const matrix: Float64Array = new Float64Array(size * stride);
  let largest: number = 0;

  for (let k: number = 0; k < count; ++k) {
    const k3: number = 3 * k;
    const cx: number = centres[k3]!;
    const cy: number = centres[k3 + 1]!;
    const cz: number = centres[k3 + 2]!;
    const row0: number = 4 * k * stride;
    const row1: number = row0 + stride;
    const row2: number = row1 + stride;
    const row3: number = row2 + stride;

    for (let j: number = 0; j < count; ++j) {
      const j3: number = 3 * j;
      const col: number = 4 * j;
      const ux: number = cx - centres[j3]!;
      const uy: number = cy - centres[j3 + 1]!;
      const uz: number = cz - centres[j3 + 2]!;
      const r: number = Math.hypot(ux, uy, uz);
      // phi = r^3, grad phi = 3 r u, and the Hessian of phi is
      // 3 (u u^T / r + r I), zero at r = 0.
      const r3: number = powBinary64(r, 3);
      const gx: number = 3 * r * ux;
      const gy: number = 3 * r * uy;
      const gz: number = 3 * r * uz;
      matrix[row0 + col] = r3;
      matrix[row0 + col + 1] = gx;
      matrix[row0 + col + 2] = gy;
      matrix[row0 + col + 3] = gz;
      matrix[row1 + col] = gx;
      matrix[row2 + col] = gy;
      matrix[row3 + col] = gz;
      if (r3 > largest) largest = r3;
      const agx: number = Math.abs(gx);
      if (agx > largest) largest = agx;
      const agy: number = Math.abs(gy);
      if (agy > largest) largest = agy;
      const agz: number = Math.abs(gz);
      if (agz > largest) largest = agz;

      if (r !== 0) {
        const hxx: number = 3 * ((ux * ux) / r + r);
        const hxy: number = 3 * ((ux * uy) / r + 0);
        const hxz: number = 3 * ((ux * uz) / r + 0);
        const hyx: number = 3 * ((uy * ux) / r + 0);
        const hyy: number = 3 * ((uy * uy) / r + r);
        const hyz: number = 3 * ((uy * uz) / r + 0);
        const hzx: number = 3 * ((uz * ux) / r + 0);
        const hzy: number = 3 * ((uz * uy) / r + 0);
        const hzz: number = 3 * ((uz * uz) / r + r);

        matrix[row1 + col + 1] = hxx;
        matrix[row1 + col + 2] = hyx;
        matrix[row1 + col + 3] = hzx;
        matrix[row2 + col + 1] = hxy;
        matrix[row2 + col + 2] = hyy;
        matrix[row2 + col + 3] = hzy;
        matrix[row3 + col + 1] = hxz;
        matrix[row3 + col + 2] = hyz;
        matrix[row3 + col + 3] = hzz;

        const ahxx: number = Math.abs(hxx);
        if (ahxx > largest) largest = ahxx;
        const ahxy: number = Math.abs(hxy);
        if (ahxy > largest) largest = ahxy;
        const ahxz: number = Math.abs(hxz);
        if (ahxz > largest) largest = ahxz;
        const ahyx: number = Math.abs(hyx);
        if (ahyx > largest) largest = ahyx;
        const ahyy: number = Math.abs(hyy);
        if (ahyy > largest) largest = ahyy;
        const ahyz: number = Math.abs(hyz);
        if (ahyz > largest) largest = ahyz;
        const ahzx: number = Math.abs(hzx);
        if (ahzx > largest) largest = ahzx;
        const ahzy: number = Math.abs(hzy);
        if (ahzy > largest) largest = ahzy;
        const ahzz: number = Math.abs(hzz);
        if (ahzz > largest) largest = ahzz;
      }
    }
    matrix[row0 + size] = 0;
    matrix[row1 + size] = normals[k3]!;
    matrix[row2 + size] = normals[k3 + 1]!;
    matrix[row3 + size] = normals[k3 + 2]!;
  }

  const solved: Float64Array | null = solveFlatDenseSystem(
    matrix,
    size,
    largest,
  );
  if (solved === null) return null;
  const alphas: Float64Array = new Float64Array(count);
  const betas: Float64Array = new Float64Array(3 * count);
  for (let j: number = 0; j < count; ++j) {
    alphas[j] = solved[4 * j]!;
    betas[3 * j] = solved[4 * j + 1]!;
    betas[3 * j + 1] = solved[4 * j + 2]!;
    betas[3 * j + 2] = solved[4 * j + 3]!;
  }
  return { centres: Float64Array.from(centres), alphas, betas };
}
