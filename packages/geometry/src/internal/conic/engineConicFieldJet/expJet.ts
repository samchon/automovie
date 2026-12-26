import type { IAutoMovieConicFieldJet } from "../../../geometry/curve/IAutoMovieConicFieldJet";
import { expBinary64 } from "../../binary64/binary64Operations";

/** Exponential of a jet, reusing `exp(a) * a_i` in the Hessian. */
export function expJet(
  a: IAutoMovieConicFieldJet.IJet,
): IAutoMovieConicFieldJet.IJet {
  const value: number = expBinary64(a[0]);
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
