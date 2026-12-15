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
  const points: Float64Array = Float64Array.from(centres);
  const count: number = points.length / 3;
  const size: number = 4 * count;
  const stride: number = size + 1;
  const matrix: Float64Array = new Float64Array(size * stride);
  let largest: number = 0;

  for (let k: number = 0; k < count; ++k) {
    const k3: number = 3 * k;
    const cx: number = points[k3]!;
    const cy: number = points[k3 + 1]!;
    const cz: number = points[k3 + 2]!;
    const row0: number = 4 * k * stride;
    const row1: number = row0 + stride;
    const row2: number = row1 + stride;
    const row3: number = row2 + stride;

    // Exchanging the centres preserves the value and Hessian and reverses
    // the gradient. The diagonal is already zero in the fresh matrix.
    for (let j: number = 0; j < k; ++j) {
      const j3: number = 3 * j;
      const col: number = 4 * j;
      const reverse: number = col * stride + 4 * k;
      const x: number = points[j3]!;
      const y: number = points[j3 + 1]!;
      const z: number = points[j3 + 2]!;
      const ux: number = cx - x;
      const uy: number = cy - y;
      const uz: number = cz - z;
      const r: number = Math.hypot(ux, uy, uz);
      if (r === 0) continue;
      const r3: number = powBinary64(r, 3);
      const scale: number = 3 * r;
      const gx: number = scale * ux;
      const gy: number = scale * uy;
      const gz: number = scale * uz;
      // Subtract in each direction to preserve signed zero at equal coordinates.
      const rx: number = scale * (x - cx);
      const ry: number = scale * (y - cy);
      const rz: number = scale * (z - cz);
      const hxx: number = 3 * ((ux * ux) / r + r);
      const hxy: number = 3 * ((ux * uy) / r + 0);
      const hxz: number = 3 * ((ux * uz) / r + 0);
      const hyy: number = 3 * ((uy * uy) / r + r);
      const hyz: number = 3 * ((uy * uz) / r + 0);
      const hzz: number = 3 * ((uz * uz) / r + r);
      matrix[row0 + col] = r3;
      matrix[row0 + col + 1] = gx;
      matrix[row0 + col + 2] = gy;
      matrix[row0 + col + 3] = gz;
      matrix[row1 + col] = gx;
      matrix[row1 + col + 1] = hxx;
      matrix[row1 + col + 2] = hxy;
      matrix[row1 + col + 3] = hxz;
      matrix[row2 + col] = gy;
      matrix[row2 + col + 1] = hxy;
      matrix[row2 + col + 2] = hyy;
      matrix[row2 + col + 3] = hyz;
      matrix[row3 + col] = gz;
      matrix[row3 + col + 1] = hxz;
      matrix[row3 + col + 2] = hyz;
      matrix[row3 + col + 3] = hzz;
      matrix[reverse] = r3;
      matrix[reverse + 1] = rx;
      matrix[reverse + 2] = ry;
      matrix[reverse + 3] = rz;
      matrix[reverse + stride] = rx;
      matrix[reverse + stride + 1] = hxx;
      matrix[reverse + stride + 2] = hxy;
      matrix[reverse + stride + 3] = hxz;
      matrix[reverse + 2 * stride] = ry;
      matrix[reverse + 2 * stride + 1] = hxy;
      matrix[reverse + 2 * stride + 2] = hyy;
      matrix[reverse + 2 * stride + 3] = hyz;
      matrix[reverse + 3 * stride] = rz;
      matrix[reverse + 3 * stride + 1] = hxz;
      matrix[reverse + 3 * stride + 2] = hyz;
      matrix[reverse + 3 * stride + 3] = hzz;
      largest = Math.max(
        largest, r3, Math.abs(gx), Math.abs(gy), Math.abs(gz),
        hxx, hyy, hzz, Math.abs(hxy), Math.abs(hxz), Math.abs(hyz),
      );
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
  return { centres: points, alphas, betas };
}
