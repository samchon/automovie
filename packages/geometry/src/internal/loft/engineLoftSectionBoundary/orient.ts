
import { CHAIN } from "./CHAIN";
import { chained } from "./chained";
import { copy } from "./copy";
import { valid } from "./valid";
import type { IAutoMovieLoftViewRead } from "../../../geometry/loft/IAutoMovieLoftViewRead";
import type { IAutoMovieViewSectionField } from "../../../geometry/loft/IAutoMovieViewSectionField";

/**
 * Reflect endpoint inputs along the station, negating first derivatives.
 *
 * Throws for chain inputs or invalid jets.
 */
export function orient(
  inputs: IAutoMovieLoftViewRead.IJets,
  sign: 1 | -1,
): IAutoMovieLoftViewRead.IJets {
  if (chained(inputs)) throw new Error(CHAIN);
  if (!valid(inputs))
    throw new Error("A native endpoint reflection needs actual scalar2.");
  if (sign === 1) return copy(inputs);
  function change(
    jet: IAutoMovieViewSectionField.IStationJet,
  ): IAutoMovieViewSectionField.IStationJet {
    return [jet[0], -jet[1], jet[2]];
  }
  return {
    extents: [0, 3, 2, 1].map(
      (q: number): IAutoMovieViewSectionField.IStationJet =>
        change(inputs.extents[q]!),
    ),
    shoulders: [3, 2, 1, 0].map(
      (q: number): IAutoMovieViewSectionField.IStationJet =>
        change(inputs.shoulders[q]!),
    ),
  };
}
