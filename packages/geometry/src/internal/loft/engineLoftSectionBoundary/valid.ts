
import { chained } from "./chained";
import type { IAutoMovieLoftViewRead } from "../../../geometry/loft/IAutoMovieLoftViewRead";
import type { IAutoMovieViewSectionField } from "../../../geometry/loft/IAutoMovieViewSectionField";

/**
 * Tell whether inputs carry admitted scalar second-order jets.
 *
 * Chain inputs are not eight scalars.
 */
export function valid(inputs: IAutoMovieLoftViewRead.IJets): boolean {
  return (
    !chained(inputs) &&
    inputs.extents.length === 4 &&
    inputs.shoulders.length === 4 &&
    [...inputs.extents, ...inputs.shoulders].every(
      (jet: IAutoMovieViewSectionField.IStationJet, q: number): boolean =>
        jet.length === 3 && jet[0] > 0 && (q < 4 || jet[0] < 1),
    )
  );
}
