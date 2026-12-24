import type { IAutoMovieConicFieldJet } from "../../../geometry/curve/IAutoMovieConicFieldJet";


/** Multiply two jets by the two-variable product rule with full Hessians. */
export function multiplyJet(
  a: IAutoMovieConicFieldJet.IJet,
  b: IAutoMovieConicFieldJet.IJet,
): IAutoMovieConicFieldJet.IJet {
  return [
    a[0] * b[0],
    a[1] * b[0] + a[0] * b[1],
    a[2] * b[0] + a[0] * b[2],
    a[3] * b[0] + 2 * a[1] * b[1] + a[0] * b[3],
    a[4] * b[0] + a[1] * b[2] + a[2] * b[1] + a[0] * b[4],
    a[5] * b[0] + 2 * a[2] * b[2] + a[0] * b[5],
  ];
}
