import type { IAutoMovieConicFieldJet } from "../../../geometry/curve/IAutoMovieConicFieldJet";


/**
 * Divide two jets by differentiating `a = q * b`, without reciprocal powers.
 */
export function divideJet(
  a: IAutoMovieConicFieldJet.IJet,
  b: IAutoMovieConicFieldJet.IJet,
): IAutoMovieConicFieldJet.IJet {
  const value: number = a[0] / b[0];
  const s: number = (a[1] - value * b[1]) / b[0];
  const p: number = (a[2] - value * b[2]) / b[0];
  return [
    value,
    s,
    p,
    (a[3] - 2 * s * b[1] - value * b[3]) / b[0],
    (a[4] - s * b[2] - p * b[1] - value * b[4]) / b[0],
    (a[5] - 2 * p * b[2] - value * b[5]) / b[0],
  ];
}
