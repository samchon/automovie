import type { IAutoMovieLoftViewRead, IAutoMovieViewSectionField } from "@automovie/interface";

import { chained } from "./chained";

/*
 * Actual scalar2 admission is distinct from value-only source availability; a
 * chain's inputs are not eight scalars.
 */
export function valid(inputs: IAutoMovieLoftViewRead.IJets): boolean {
  return (
    inputs !== null &&
    inputs !== undefined &&
    !chained(inputs) &&
    inputs.extents.length === 4 &&
    inputs.shoulders.length === 4 &&
    [...inputs.extents, ...inputs.shoulders].every(
      (jet: IAutoMovieViewSectionField.IStationJet, q: number): boolean =>
        jet.length === 3 && jet[0] > 0 && (q < 4 || jet[0] < 1),
    )
  );
}
