import type { IAutoMovieLoftSectionFrame } from "@automovie/interface";

import { matrix } from "./matrix";
import { transpose } from "./transpose";
import { multiply } from "./multiply";
import { apply } from "./apply";
import { logarithm } from "./logarithm";

/** Interpolate the frame between two layers at `t` in `[0, 1]`. */
export function interpolate(
  a: IAutoMovieLoftSectionFrame,
  b: IAutoMovieLoftSectionFrame,
  ta: readonly [number, number, number],
  tb: readonly [number, number, number],
  t: number,
  wa?: readonly [number, number, number],
  wb?: readonly [number, number, number],
): IAutoMovieLoftSectionFrame {
  // Cubic Hermite origin.
  const h00: number = 2 * t ** 3 - 3 * t ** 2 + 1;
  const h10: number = t ** 3 - 2 * t ** 2 + t;
  const h01: number = -2 * t ** 3 + 3 * t ** 2;
  const h11: number = t ** 3 - t ** 2;
  const origin: [number, number, number] = [0, 1, 2].map(
    (k: number): number =>
      h00 * a.origin[k]! + h10 * ta[k]! + h01 * b.origin[k]! + h11 * tb[k]!,
  ) as [number, number, number];

  // Identical orientations without turning need no rotation; this keeps
  // horizontal chains bit-for-bit on their axes.
  function still(w: readonly [number, number, number] | undefined): boolean {
    return (
      w !== undefined &&
      Math.abs(w[0]) + Math.abs(w[1]) + Math.abs(w[2]) < 1e-12
    );
  }
  if (
    same(a.u, b.u) &&
    same(a.v, b.v) &&
    ((wa === undefined && wb === undefined) || (still(wa) && still(wb)))
  )
    return { origin, u: a.u, v: a.v };

  // R(t) = Ra exp([h(t)]x), h a cubic Hermite curve in the rotation
  // vectors of a's body frame: h(0) = 0, h(1) = phi = log(Ra^T Rb), and
  // dR/dt = R [Jr(h) h']x with Jr the right Jacobian of exp, so the end
  // derivatives that give body angular velocities Ra^T wa at a and
  // Rb^T wb at b are h'(0) = Ra^T wa and h'(1) = Jr(phi)^-1 Rb^T wb. With
  // both velocities phi (slerp's), h(t) = t phi, which is slerp.
  const Ra: number[][] = matrix(a);
  const Rb: number[][] = matrix(b);
  const phi: [number, number, number] = logarithm(
    multiply(transpose(Ra), Rb),
  );
  const da: [number, number, number] =
    wa === undefined ? phi : apply(transpose(Ra), wa);
  const db: [number, number, number] =
    wb === undefined ? phi : inverseJacobian(phi, apply(transpose(Rb), wb));
  const h: [number, number, number] = [0, 1, 2].map(
    (k: number): number => h10 * da[k]! + h01 * phi[k]! + h11 * db[k]!,
  ) as [number, number, number];
  const R: number[][] = multiply(Ra, exponential(h));
  return {
    origin,
    u: [R[0]![0]!, R[1]![0]!, R[2]![0]!],
    v: [R[0]![2]!, R[1]![2]!, R[2]![2]!],
  };
}

/** Take the cross product. */
function cross(
  a: readonly [number, number, number],
  b: readonly [number, number, number],
): [number, number, number] {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

/** Build a rotation vector's matrix by Rodrigues' formula. */
function exponential(p: readonly [number, number, number]): number[][] {
  const angle: number = Math.hypot(p[0], p[1], p[2]);
  // sin(a)/a and (1 - cos(a))/a^2, by series near zero.
  const A: number =
    angle < 1e-6 ? 1 - angle ** 2 / 6 : Math.sin(angle) / angle;
  const B: number =
    angle < 1e-6 ? 0.5 - angle ** 2 / 24 : (1 - Math.cos(angle)) / angle ** 2;
  const [x, y, z] = p;
  const K: number[][] = [
    [0, -z, y],
    [z, 0, -x],
    [-y, x, 0],
  ];
  const K2: number[][] = multiply(K, K);
  return [0, 1, 2].map((i: number): number[] =>
    [0, 1, 2].map(
      (j: number): number =>
        (i === j ? 1 : 0) + A * K[i]![j]! + B * K2[i]![j]!,
    ),
  );
}

/**
 * Apply the rotation exponential's inverse right Jacobian at `p` to `x`.
 *
 * `x + (p x x) / 2 + c p x (p x x)`, `c = 1/a^2 - (1 + cos a) / (2 a sin a)`.
 */
function inverseJacobian(
  p: readonly [number, number, number],
  x: readonly [number, number, number],
): [number, number, number] {
  const angle: number = Math.hypot(p[0], p[1], p[2]);
  const c: number =
    angle < 1e-4
      ? 1 / 12 + angle ** 2 / 720
      : 1 / angle ** 2 -
        (1 + Math.cos(angle)) / (2 * angle * Math.sin(angle));
  const px: [number, number, number] = cross(p, x);
  const ppx: [number, number, number] = cross(p, px);
  return [0, 1, 2].map(
    (k: number): number => x[k]! + px[k]! / 2 + c * ppx[k]!,
  ) as [number, number, number];
}

/** Whether two unit vectors are equal to rounding. */
function same(
  a: readonly [number, number, number],
  b: readonly [number, number, number],
): boolean {
  return (
    Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) <
    1e-12
  );
}
