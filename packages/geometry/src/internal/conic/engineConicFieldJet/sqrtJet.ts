import type { IAutoMovieConicFieldJet } from "../../../geometry/curve/IAutoMovieConicFieldJet";


/** Square root of a jet by implicit recurrence, avoiding inverse powers. */
export function sqrtJet(
  a: IAutoMovieConicFieldJet.IJet,
): IAutoMovieConicFieldJet.IJet {
  const value: number = Math.sqrt(a[0]);
  const s: number = a[1] / (2 * value);
  const p: number = a[2] / (2 * value);
  return [
    value,
    s,
    p,
    a[3] / (2 * value) - (s / value) * s,
    a[4] / (2 * value) - (s / value) * p,
    a[5] / (2 * value) - (p / value) * p,
  ];
}
