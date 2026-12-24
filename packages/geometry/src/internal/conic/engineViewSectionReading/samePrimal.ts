import type { IAutoMovieConicFieldJet } from "../../../geometry/curve/IAutoMovieConicFieldJet";


/** Compare one explicit tuple primal with the numeric snapshot. */
export function samePrimal(
  value: IAutoMovieConicFieldJet.IJet,
  numeric: number,
): boolean {
  return value[0] === numeric;
}
