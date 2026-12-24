import type { IAutoMovieConicFieldJet } from "../../../geometry/curve/IAutoMovieConicFieldJet";


/** Logarithm of a jet: normalized Hessian minus the gradient outer product. */
export function logJet(
  a: IAutoMovieConicFieldJet.IJet,
): IAutoMovieConicFieldJet.IJet {
  const s: number = a[1] / a[0];
  const p: number = a[2] / a[0];
  return [
    Math.log(a[0]),
    s,
    p,
    a[3] / a[0] - s * s,
    a[4] / a[0] - s * p,
    a[5] / a[0] - p * p,
  ];
}
