import type { IAutoMovieConicFieldJet } from "../../../geometry/curve/IAutoMovieConicFieldJet";


/** Exponential of a jet, reusing `exp(a) * a_i` in the Hessian. */
export function expJet(
  a: IAutoMovieConicFieldJet.IJet,
): IAutoMovieConicFieldJet.IJet {
  const value: number = Math.exp(a[0]);
  const s: number = value * a[1];
  const p: number = value * a[2];
  return [
    value,
    s,
    p,
    value * a[3] + s * a[1],
    value * a[4] + s * a[2],
    value * a[5] + p * a[2],
  ];
}
