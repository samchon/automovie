import type { IAutoMovieConicFieldJet } from "../../../geometry/curve/IAutoMovieConicFieldJet";
import { cbrtBinary64 } from "../../binary64/binary64Operations/cbrtBinary64";

/** Cube root of a jet by differentiating `y³ = a` with representable powers. */
export function cbrtJet(
  a: IAutoMovieConicFieldJet.IJet,
): IAutoMovieConicFieldJet.IJet {
  const value: number = cbrtBinary64(a[0]);
  const square: number = value * value;
  const s: number = a[1] / (3 * square);
  const p: number = a[2] / (3 * square);
  return [
    value,
    s,
    p,
    a[3] / (3 * square) - 2 * (s / value) * s,
    a[4] / (3 * square) - 2 * (s / value) * p,
    a[5] / (3 * square) - 2 * (p / value) * p,
  ];
}
