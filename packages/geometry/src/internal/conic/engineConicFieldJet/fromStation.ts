import type { IAutoMovieConicFieldJet } from "../../../geometry/curve/IAutoMovieConicFieldJet";


/**
 * Lift a station scalar `[value, ds, dss]` to a jet.
 *
 * The phase is held constant.
 */
export function fromStation(
  input: readonly [number, number, number],
): IAutoMovieConicFieldJet.IJet {
  return [input[0], input[1], 0, input[2], 0, 0];
}
