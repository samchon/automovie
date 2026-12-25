import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { IHermiteField } from "./IHermiteField";

/**
 * Evaluate a Hermite radial basis function field and its gradient at a
 * point.
 *
 * Derived: the derivative of Vaillant et al. 2013, equation 1, with
 * `phi(r) = r^3`: each centre adds `alpha r^3 + 3 r (beta . u)` and the
 * gradient `3 alpha r u + 3 ((beta . u) u / r + r beta)`, `u` the offset
 * from the centre and `r` its length.
 *
 * @param gradient Receives the gradient, `[x, y, z]`.
 * @returns The field's value, metres-like: zero on the fitted surface.
 */
export function evaluateHermiteField(
  field: Readonly<Record<keyof IHermiteField, ArrayLike<number>>>,
  x: number,
  y: number,
  z: number,
  gradient: Float64Array,
): number {
  const { centres, alphas, betas } = field;
  const count: number = alphas.length;
  let value: number = 0;
  let gx: number = 0;
  let gy: number = 0;
  let gz: number = 0;
  let j3: number = 0;
  for (let j: number = 0; j < count; ++j) {
    const ux: number = x - centres[j3]!;
    const uy: number = y - centres[j3 + 1]!;
    const uz: number = z - centres[j3 + 2]!;
    const r2: number = ux * ux + uy * uy + uz * uz;
    const r: number =
      r2 > 1e-200 && r2 < 1e200 ? Math.sqrt(r2) : hypotBinary64(ux, uy, uz);
    const alpha: number = alphas[j]!;
    const bx: number = betas[j3]!;
    const by: number = betas[j3 + 1]!;
    const bz: number = betas[j3 + 2]!;
    j3 += 3;
    const along: number = bx * ux + by * uy + bz * uz;
    const threeR: number = 3 * r;
    value += alpha * r * r * r + threeR * along;
    const scale: number = threeR * alpha + (r === 0 ? 0 : (3 * along) / r);
    gx += scale * ux + threeR * bx;
    gy += scale * uy + threeR * by;
    gz += scale * uz + threeR * bz;
  }
  gradient[0] = gx;
  gradient[1] = gy;
  gradient[2] = gz;
  return value;
}
