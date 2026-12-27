import { squareOf } from "../scalar-arithmetic/squareOf";
import type { IHermiteField } from "./IHermiteField";

/**
 * Greatest second derivative of a Hermite field at its own centres, as the
 * Frobenius norm of its matrix.
 *
 * Derived from `evaluateHermiteField`: with the offset u from a centre and its
 * length r a centre adds 3 alpha (r I + u u' / r) and
 * 3 ((beta . u) (I / r - u u' / r^3) + (u beta' + beta u') / r). A centre's own
 * second part has no one value at the centre itself, and is 6 |beta| at most.
 * The work is the square of the number of centres, once for a field.
 */
export function measureHermiteBend(
  { centres, alphas, betas }: Readonly<Record<keyof IHermiteField, ArrayLike<number>>>,
): number {
  let most: number = 0;
  for (let i = 0; i < alphas.length; ++i) {
    let [xx, yy, zz, xy, xz, yz]: [number, number, number, number, number, number] = [
      0, 0, 0, 0, 0, 0,
    ];
    for (let j = 0; j < alphas.length; ++j) {
      if (j === i) continue;
      const x: number = centres[3 * i]! - centres[3 * j]!;
      const y: number = centres[3 * i + 1]! - centres[3 * j + 1]!;
      const z: number = centres[3 * i + 2]! - centres[3 * j + 2]!;
      const r: number = Math.sqrt(x * x + y * y + z * z);
      if (r === 0) continue;
      const [bx, by, bz]: [number, number, number] = [
        betas[3 * j]!,
        betas[3 * j + 1]!,
        betas[3 * j + 2]!,
      ];
      const along: number = (bx * x + by * y + bz * z) / r;
      const round: number = 3 * (alphas[j]! * r + along);
      const out: number = 3 * (alphas[j]! / r - along / (r * r));
      const turn: number = 3 / r;
      xx += round + out * x * x + 2 * turn * x * bx;
      yy += round + out * y * y + 2 * turn * y * by;
      zz += round + out * z * z + 2 * turn * z * bz;
      xy += out * x * y + turn * (x * by + y * bx);
      xz += out * x * z + turn * (x * bz + z * bx);
      yz += out * y * z + turn * (y * bz + z * by);
    }
    const own: number = 6 *
      Math.sqrt(squareOf(betas[3 * i]!) + squareOf(betas[3 * i + 1]!) + squareOf(betas[3 * i + 2]!));
    most =
      Math.max(most, own + Math.sqrt(xx * xx + yy * yy + zz * zz + 2 * (xy * xy + xz * xz + yz * yz)));
  }
  return most;
}
