import type { IAutoMovieLoftSectionFrame } from "@automovie/interface";

import { powBinary64 } from "../../binary64/binary64Operations";
import { apply } from "./apply";
import { exponential } from "./exponential";
import { inverseJacobian } from "./inverseJacobian";
import { logarithm } from "./logarithm";
import { matrix } from "./matrix";
import { multiply } from "./multiply";
import { sameDirection } from "./sameDirection";
import { transpose } from "./transpose";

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
  const h00: number = 2 * powBinary64(t, 3) - 3 * t ** 2 + 1;
  const h10: number = powBinary64(t, 3) - 2 * t ** 2 + t;
  const h01: number = -2 * powBinary64(t, 3) + 3 * t ** 2;
  const h11: number = powBinary64(t, 3) - t ** 2;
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
    sameDirection(a.u, b.u) &&
    sameDirection(a.v, b.v) &&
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
  const phi: [number, number, number] = logarithm(multiply(transpose(Ra), Rb));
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
